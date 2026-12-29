import { z } from 'zod';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, createId, loadStore, saveStore } from '@/src/server/store';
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
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody(req);
  const parsed = orderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid order update.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

  const now = new Date().toISOString();
  const changes: string[] = [];

  if (parsed.data.driverId !== undefined) {
    if (!parsed.data.driverId) {
      order.delivery.driverId = undefined;
      order.delivery.driverName = undefined;
      order.delivery.driverPhone = undefined;
      order.delivery.acceptedByDriver = false;
      changes.push('Unassigned delivery personnel');
    } else {
      const driver = store.users.find((u) => u.id === parsed.data.driverId && u.role === 'DELIVERY');
      if (!driver) return Response.json({ error: 'Delivery driver not found.' }, { status: 400 });
      order.delivery.driverId = driver.id;
      order.delivery.driverName = driver.fullName;
      order.delivery.driverPhone = driver.phone;
      order.delivery.acceptedByDriver = false;
      changes.push(`Assigned to ${driver.fullName}`);
    }
  }

  if (parsed.data.estimatedDeliveryDate) {
    order.delivery.estimatedDeliveryDate = parsed.data.estimatedDeliveryDate;
  }

  if (parsed.data.paymentStatus && parsed.data.paymentStatus !== order.paymentStatus) {
    order.paymentStatus = parsed.data.paymentStatus as PaymentStatus;
    const payment = store.payments.find((p) => p.orderId === order.id);
    if (payment) {
      payment.status = order.paymentStatus;
      payment.updatedAt = now;
    }
    changes.push(`Payment set to ${order.paymentStatus}`);
  }

  if (parsed.data.status && parsed.data.status !== order.status) {
    const prevStatus = order.status;
    order.status = parsed.data.status as OrderStatus;

    if (order.status === 'CANCELLED' && prevStatus !== 'CANCELLED') {
      for (const item of order.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (prod) {
          const prev = prod.stock;
          prod.stock += item.quantity;
          store.inventoryTransactions.unshift({
            id: createId('inv'),
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            delta: item.quantity,
            previousStock: prev,
            newStock: prod.stock,
            reason: 'ORDER_CANCELLED',
            reference: order.orderNumber,
            performedBy: auth.authUser.fullName,
            createdAt: now,
          });
        }
      }
    }

    order.trackingHistory.push({
      id: createId('trk'),
      status: order.status,
      note: parsed.data.note || `Order status updated to ${order.status.replace(/_/g, ' ')}.`,
      updatedBy: auth.authUser.fullName,
      timestamp: now,
    });
    changes.push(`Status: ${order.status}`);
  } else if (parsed.data.note) {
    order.delivery.deliveryNotes = parsed.data.note;
  }

  order.updatedAt = now;
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'ORDER_UPDATED',
    target: order.orderNumber,
    details: changes.join('; ') || 'Updated delivery notes.',
  });
  saveStore(store);

  return Response.json({ order });
}
