import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';
import type { OrderStatus, PaymentStatus } from '@/src/types';

const orderUpdateSchema = z.object({
  status: z
    .enum([
      'ORDER_PLACED',
      'ORDER_CONFIRMED',
      'PROCESSING',
      'READY_FOR_DISPATCH',
      'DISPATCHED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'DELIVERY_FAILED',
      'RETURNED',
    ])
    .optional(),
  note: z.string().trim().max(300).optional(),
  driverId: z.string().trim().optional().nullable(),
  estimatedDeliveryDate: z.string().trim().max(30).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = orderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid order update.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true, delivery: true, trackingHistory: true, payments: true },
    });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    const now = new Date();
    const changes: string[] = [];

    let driverPatch: {
      driverId: string | null;
      driverName: string | null;
      driverPhone: string | null;
      acceptedByDriver: boolean;
    } | null = null;

    if (parsed.data.driverId !== undefined) {
      if (!parsed.data.driverId) {
        driverPatch = {
          driverId: null,
          driverName: null,
          driverPhone: null,
          acceptedByDriver: false,
        };
        changes.push('Unassigned delivery personnel');
      } else {
        const driver = await prisma.user.findFirst({
          where: { id: parsed.data.driverId, role: 'DELIVERY' },
        });
        if (!driver) return Response.json({ error: 'Delivery driver not found.' }, { status: 400 });
        driverPatch = {
          driverId: driver.id,
          driverName: driver.fullName,
          driverPhone: driver.phone,
          acceptedByDriver: false,
        };
        changes.push(`Assigned to ${driver.fullName}`);
      }
    }

    const statusChanged = Boolean(parsed.data.status && parsed.data.status !== order.status);
    const nextStatus = (parsed.data.status ?? order.status) as OrderStatus;
    const paymentChanged = Boolean(
      parsed.data.paymentStatus && parsed.data.paymentStatus !== order.paymentStatus
    );
    const nextPaymentStatus = (parsed.data.paymentStatus ?? order.paymentStatus) as PaymentStatus;

    if (paymentChanged) {
      changes.push(`Payment set to ${nextPaymentStatus}`);
    }
    if (statusChanged) {
      changes.push(`Status: ${nextStatus}`);
    }

    const shouldRestock = nextStatus === 'CANCELLED' && order.status !== 'CANCELLED';

    const updatedOrder = await prisma.$transaction(
      async (tx) => {
        if (shouldRestock) {
          for (const item of order.items) {
            if (!item.productId) continue;
            const prod = await tx.product.findUnique({ where: { id: item.productId } });
            if (!prod) continue;
            const prev = prod.stock;
            const nextStock = prev + item.quantity;
            await tx.product.update({
              where: { id: prod.id },
              data: { stock: { increment: item.quantity }, updatedAt: now },
            });
            await tx.inventoryTransaction.create({
              data: {
                id: createId('inv'),
                productId: prod.id,
                productName: prod.name,
                sku: prod.sku,
                delta: item.quantity,
                previousStock: prev,
                newStock: nextStock,
                reason: 'ORDER_CANCELLED',
                reference: order.orderNumber,
                performedBy: auth.authUser.fullName,
                createdAt: now,
              },
            });
          }
        }

        if (paymentChanged) {
          await tx.paymentRecord.updateMany({
            where: { orderId: order.id },
            data: {
              status: nextPaymentStatus,
              updatedAt: now,
              ...(nextPaymentStatus === 'PAID'
                ? { verifiedAt: now, verifiedBy: auth.authUser.fullName }
                : {}),
            },
          });
        }

        const deliveryUpdateData = {
          ...(driverPatch ?? {}),
          ...(parsed.data.estimatedDeliveryDate
            ? { estimatedDeliveryDate: parsed.data.estimatedDeliveryDate }
            : {}),
          ...(!statusChanged && parsed.data.note ? { deliveryNotes: parsed.data.note } : {}),
        };

        const saved = await tx.order.update({
          where: { id: order.id },
          data: {
            status: nextStatus,
            paymentStatus: nextPaymentStatus,
            updatedAt: now,
            ...(Object.keys(deliveryUpdateData).length > 0
              ? {
                  delivery: {
                    upsert: {
                      create: {
                        acceptedByDriver: false,
                        gpsEnabled: false,
                        ...deliveryUpdateData,
                      },
                      update: deliveryUpdateData,
                    },
                  },
                }
              : {}),
            ...(statusChanged
              ? {
                  trackingHistory: {
                    create: {
                      id: createId('trk'),
                      status: nextStatus,
                      note:
                        parsed.data.note ||
                        `Order status updated to ${nextStatus.replace(/_/g, ' ')}.`,
                      updatedBy: auth.authUser.fullName,
                      timestamp: now,
                    },
                  },
                }
              : {}),
          },
          include: { items: true, delivery: true, trackingHistory: true },
        });

        await tx.auditLog.create({
          data: {
            id: createId('aud'),
            actorId: auth.authUser.id,
            actorName: auth.authUser.fullName,
            actorRole: 'ADMIN',
            action: 'ORDER_UPDATED',
            target: order.orderNumber,
            details: changes.join('; ') || 'Updated delivery notes.',
            timestamp: now,
          },
        });

        return saved;
      },
      { timeout: 15000 }
    );

    return Response.json({ order: mapOrder(updatedOrder) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update order.');
  }
}
