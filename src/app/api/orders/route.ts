import { z } from 'zod';
import {
  calculateOrderTotals,
  formatTyreSize,
  getEffectivePrice,
  normalizePhone,
} from '@/src/lib/domain';
import { checkRateLimit } from '@/src/server/auth';
import { getOptionalAuthUser, readJsonBody } from '@/src/server/nextAuth';
import {
  appendNotification,
  createId,
  generateOrderNumber,
  loadStore,
  saveStore,
} from '@/src/server/store';
import type { Order, OrderItem, PaymentRecord } from '@/src/types';

const globalForIdempotency = globalThis as unknown as {
  __sisiraIdempotencyKeys?: Map<string, string>;
};
const recentIdempotencyKeys = (globalForIdempotency.__sisiraIdempotencyKeys ??= new Map<
  string,
  string
>());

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

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/orders', 15, 60_000);
  if (limited) return limited;

  const { authUser } = getOptionalAuthUser(req);
  const body = await readJsonBody(req);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid checkout information.' },
      { status: 400 }
    );
  }

  const store = loadStore();

  if (parsed.data.idempotencyKey && recentIdempotencyKeys.has(parsed.data.idempotencyKey)) {
    const existingOrderId = recentIdempotencyKeys.get(parsed.data.idempotencyKey);
    const existing = store.orders.find((o) => o.id === existingOrderId);
    if (existing) {
      return Response.json({ order: existing, deduplicated: true }, { status: 200 });
    }
  }

  const wc = store.websiteContent;
  if (parsed.data.paymentMethod === 'PAYHERE' && !wc.enablePayHere) {
    return Response.json(
      { error: 'Online PayHere payments are currently disabled.' },
      { status: 400 }
    );
  }
  if (parsed.data.paymentMethod === 'COD' && !wc.enableCod) {
    return Response.json({ error: 'Cash on Delivery is currently disabled.' }, { status: 400 });
  }
  if (parsed.data.paymentMethod === 'BANK_TRANSFER' && !wc.enableBankTransfer) {
    return Response.json({ error: 'Bank Transfer is currently disabled.' }, { status: 400 });
  }

  const orderItems: OrderItem[] = [];
  for (const reqItem of parsed.data.items) {
    const product = store.products.find((p) => p.id === reqItem.productId);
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
    });
  }

  const totals = calculateOrderTotals(
    orderItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
    parsed.data.customer.district,
    parsed.data.promoCode,
    wc.freeDeliveryThreshold
  );

  const now = new Date().toISOString();
  const orderNumber = generateOrderNumber(store.orders.length);
  const orderId = createId('ord');
  const paymentRefPrefix =
    parsed.data.paymentMethod === 'PAYHERE'
      ? 'PH'
      : parsed.data.paymentMethod === 'BANK_TRANSFER'
        ? 'BT'
        : 'COD';
  const paymentReference = `${paymentRefPrefix}-${orderNumber.slice(-8)}`;

  for (const item of orderItems) {
    const product = store.products.find((p) => p.id === item.productId)!;
    const previousStock = product.stock;
    product.stock -= item.quantity;
    product.updatedAt = now;
    store.inventoryTransactions.unshift({
      id: createId('inv'),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      delta: -item.quantity,
      previousStock,
      newStock: product.stock,
      reason: 'ORDER_RESERVED',
      reference: orderNumber,
      performedBy: authUser?.fullName || parsed.data.customer.fullName,
      createdAt: now,
    });

    if (product.stock <= product.lowStockThreshold) {
      appendNotification(store, {
        audience: 'ADMIN',
        channel: 'IN_APP',
        title: `Low stock alert: ${product.name}`,
        message: `Remaining stock is ${product.stock} unit(s) after order ${orderNumber}.`,
      });
    }
  }

  const estimatedDate = new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString().slice(0, 10);

  const order: Order = {
    id: orderId,
    orderNumber,
    userId: authUser?.id,
    customer: {
      ...parsed.data.customer,
      phone: normalizePhone(parsed.data.customer.phone),
    },
    items: orderItems,
    subtotal: totals.subtotal,
    discount: totals.discount,
    promoCode: totals.appliedPromo,
    deliveryFee: totals.deliveryFee,
    total: totals.total,
    status: 'ORDER_PLACED',
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: 'PENDING',
    paymentReference,
    delivery: {
      acceptedByDriver: false,
      estimatedDeliveryDate: estimatedDate,
      gpsEnabled: false,
    },
    trackingHistory: [
      {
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
    ],
    createdAt: now,
    updatedAt: now,
  };

  const paymentRecord: PaymentRecord = {
    id: createId('pay'),
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customer.fullName,
    amount: order.total,
    method: order.paymentMethod,
    status: 'PENDING',
    reference: paymentReference,
    gatewayMode:
      order.paymentMethod === 'PAYHERE'
        ? process.env.PAYHERE_SANDBOX === 'false'
          ? 'LIVE'
          : 'SANDBOX'
        : 'OFFLINE',
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order);
  store.payments.unshift(paymentRecord);
  appendNotification(store, {
    audience: 'ADMIN',
    channel: 'IN_APP',
    title: `New order ${order.orderNumber}`,
    message: `${order.customer.fullName} ordered ${orderItems.length} line item(s) totaling LKR ${order.total.toLocaleString('en-LK')}.`,
  });
  saveStore(store);

  if (parsed.data.idempotencyKey) {
    recentIdempotencyKeys.set(parsed.data.idempotencyKey, order.id);
  }

  return Response.json(
    {
      order,
      payHereConfigured: Boolean(
        process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET
      ),
    },
    { status: 201 }
  );
}
