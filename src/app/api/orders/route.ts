import { z } from 'zod';
import {
  calculateOrderTotals,
  formatTyreSize,
  getEffectivePrice,
  normalizePhone,
} from '@/src/lib/domain';
import { checkRateLimit, verifyCsrfOrigin } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { getOptionalAuthUser, readJsonBody } from '@/src/server/nextAuth';
import {
  createId,
  generateOrderNumber,
  handlePrismaError,
} from '@/src/server/prismaHelpers';
import { mapOrder, mapProduct } from '@/src/server/prismaMappers';

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(80).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(40),
      })
    )
    .min(1, 'Cart cannot be empty'),
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(160),
    phone: z.string().trim().min(7).max(24),
    address: z.string().trim().min(5).max(260),
    district: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().min(3).max(16),
    instructions: z.string().trim().max(300).optional(),
  }),
  paymentMethod: z.enum(['PAYHERE', 'COD', 'BANK_TRANSFER']),
  promoCode: z.string().trim().max(32).optional(),
});

class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/orders', 15, 60_000);
  if (limited) return limited;

  try {
    const { authUser, authSource } = await getOptionalAuthUser(req);
    if (authSource === 'cookie') {
      const csrfError = verifyCsrfOrigin(req);
      if (csrfError) return csrfError;
    }
    const body = await readJsonBody(req);
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout information.' },
        { status: 400 }
      );
    }

    if (parsed.data.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: parsed.data.idempotencyKey },
        include: { items: true, delivery: true, trackingHistory: true },
      });
      if (existing) {
        return Response.json({ order: mapOrder(existing), deduplicated: true }, { status: 200 });
      }
    }

    const [settings, orderCount, dbProducts] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: 'default' } }),
      prisma.order.count(),
      prisma.product.findMany({
        where: { id: { in: parsed.data.items.map((i) => i.productId) } },
        include: { brand: true, category: true, spec: true },
      }),
    ]);

    if (
      parsed.data.paymentMethod === 'PAYHERE' &&
      ((settings && !settings.enablePayHere) ||
        !process.env.PAYHERE_MERCHANT_ID ||
        !process.env.PAYHERE_MERCHANT_SECRET)
    ) {
      return Response.json(
        { error: 'Online PayHere payments are currently disabled.' },
        { status: 400 }
      );
    }
    if (parsed.data.paymentMethod === 'COD' && settings && !settings.enableCod) {
      return Response.json({ error: 'Cash on Delivery is currently disabled.' }, { status: 400 });
    }
    if (
      parsed.data.paymentMethod === 'BANK_TRANSFER' &&
      settings &&
      !settings.enableBankTransfer
    ) {
      return Response.json({ error: 'Bank Transfer is currently disabled.' }, { status: 400 });
    }

    const productMap = new Map(dbProducts.map((p) => [p.id, mapProduct(p)]));
    const orderItems: Array<{
      productId: string;
      sku: string;
      name: string;
      brandName: string;
      sizeLabel: string;
      imageUrl: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
      lowStockThreshold: number;
      currentStock: number;
    }> = [];

    for (const reqItem of parsed.data.items) {
      const product = productMap.get(reqItem.productId);
      if (!product || !product.available) {
        return Response.json(
          { error: 'One or more requested tyres are no longer available.' },
          { status: 400 }
        );
      }
      if (product.stock < reqItem.quantity) {
        return Response.json(
          {
            error: `Only ${product.stock} unit(s) available for ${product.name} (${formatTyreSize(product.spec)}).`,
          },
          { status: 409 }
        );
      }
      const unitPrice = getEffectivePrice(product);
      orderItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        brandName: product.brandName,
        sizeLabel: formatTyreSize(product.spec),
        imageUrl: product.images[0] || '',
        unitPrice,
        quantity: reqItem.quantity,
        lineTotal: unitPrice * reqItem.quantity,
        lowStockThreshold: product.lowStockThreshold,
        currentStock: product.stock,
      });
    }

    const freeDeliveryThreshold = settings?.freeDeliveryThreshold ?? 75000;
    const totals = calculateOrderTotals(
      orderItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
      parsed.data.customer.district,
      parsed.data.promoCode,
      freeDeliveryThreshold
    );

    const now = new Date();
    const orderNumber = generateOrderNumber(orderCount);
    const orderId = createId('ord');
    const paymentRefPrefix =
      parsed.data.paymentMethod === 'PAYHERE'
        ? 'PH'
        : parsed.data.paymentMethod === 'BANK_TRANSFER'
          ? 'BT'
          : 'COD';
    const paymentReference = `${paymentRefPrefix}-${orderNumber.slice(-8)}`;
    const estimatedDate = new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString().slice(0, 10);
    const performedBy = authUser?.fullName || parsed.data.customer.fullName;

    const createdOrder = await prisma.$transaction(
      async (tx) => {
        for (const item of orderItems) {
          const updated = await tx.product.updateMany({
            where: {
              id: item.productId,
              available: true,
              stock: { gte: item.quantity },
            },
            data: {
              stock: { decrement: item.quantity },
            },
          });

          if (updated.count === 0) {
            throw new InsufficientStockError(
              `Insufficient stock for ${item.name} (${item.sizeLabel}).`
            );
          }

          const freshProduct = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stock: true, lowStockThreshold: true, name: true },
          });
          const newStock = freshProduct?.stock ?? Math.max(0, item.currentStock - item.quantity);
          const previousStock = newStock + item.quantity;

          await tx.inventoryTransaction.create({
            data: {
              id: createId('inv'),
              productId: item.productId,
              productName: item.name,
              sku: item.sku,
              delta: -item.quantity,
              previousStock,
              newStock,
              reason: 'ORDER_RESERVED',
              reference: orderNumber,
              performedBy,
              createdAt: now,
            },
          });

          if (newStock <= item.lowStockThreshold) {
            await tx.notificationItem.create({
              data: {
                id: createId('not'),
                audience: 'ADMIN',
                channel: 'IN_APP',
                title: `Low stock alert: ${item.name}`,
                message: `Remaining stock is ${newStock} unit(s) after order ${orderNumber}.`,
                read: false,
                createdAt: now,
              },
            });
          }
        }

        const order = await tx.order.create({
          data: {
            id: orderId,
            orderNumber,
            idempotencyKey: parsed.data.idempotencyKey ?? null,
            userId: authUser?.id ?? null,
            customerFullName: parsed.data.customer.fullName,
            customerEmail: parsed.data.customer.email,
            customerPhone: normalizePhone(parsed.data.customer.phone),
            customerAddress: parsed.data.customer.address,
            customerDistrict: parsed.data.customer.district,
            customerCity: parsed.data.customer.city,
            customerPostalCode: parsed.data.customer.postalCode,
            customerInstructions: parsed.data.customer.instructions ?? null,
            subtotal: totals.subtotal,
            discount: totals.discount,
            promoCode: totals.appliedPromo ?? null,
            deliveryFee: totals.deliveryFee,
            total: totals.total,
            status: 'ORDER_PLACED',
            paymentMethod: parsed.data.paymentMethod,
            paymentStatus: 'PENDING',
            paymentReference,
            createdAt: now,
            updatedAt: now,
            items: {
              create: orderItems.map((i) => ({
                productId: i.productId,
                sku: i.sku,
                name: i.name,
                brandName: i.brandName,
                sizeLabel: i.sizeLabel,
                imageUrl: i.imageUrl,
                unitPrice: i.unitPrice,
                quantity: i.quantity,
                lineTotal: i.lineTotal,
              })),
            },
            delivery: {
              create: {
                acceptedByDriver: false,
                estimatedDeliveryDate: estimatedDate,
                gpsEnabled: false,
              },
            },
            trackingHistory: {
              create: {
                id: createId('trk'),
                status: 'ORDER_PLACED',
                note:
                  parsed.data.paymentMethod === 'PAYHERE'
                    ? 'Order placed. Awaiting verified PayHere payment confirmation.'
                    : parsed.data.paymentMethod === 'BANK_TRANSFER'
                      ? 'Order placed. Awaiting bank transfer verification.'
                      : 'Order placed with Cash on Delivery.',
                updatedBy: 'System',
                timestamp: now,
              },
            },
            payments: {
              create: {
                id: createId('pay'),
                orderNumber,
                customerName: parsed.data.customer.fullName,
                amount: totals.total,
                method: parsed.data.paymentMethod,
                status: 'PENDING',
                reference: paymentReference,
                gatewayMode:
                  parsed.data.paymentMethod === 'PAYHERE'
                    ? process.env.PAYHERE_SANDBOX === 'false'
                      ? 'LIVE'
                      : 'SANDBOX'
                    : 'OFFLINE',
                provider: parsed.data.paymentMethod === 'PAYHERE' ? 'PAYHERE' : null,
                createdAt: now,
                updatedAt: now,
              },
            },
          },
          include: { items: true, delivery: true, trackingHistory: true },
        });

        await tx.notificationItem.create({
          data: {
            id: createId('not'),
            audience: 'ADMIN',
            channel: 'IN_APP',
            title: `New order ${order.orderNumber}`,
            message: `${order.customerFullName} ordered ${orderItems.length} line item(s) totaling LKR ${order.total.toLocaleString('en-LK')}.`,
            read: false,
            createdAt: now,
          },
        });

        return order;
      },
      { timeout: 15000 }
    );

    return Response.json(
      {
        order: mapOrder(createdOrder),
        payHereConfigured: Boolean(
          process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET
        ),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      return Response.json({ error: err.message }, { status: 409 });
    }
    return handlePrismaError(err, 'Unable to place order.');
  }
}
