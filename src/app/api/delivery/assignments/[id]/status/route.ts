import { z } from 'zod';
import { getAllowedStatusUpdates } from '@/src/lib/domain';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, appendNotification, createId, loadStore, saveStore } from '@/src/server/store';
import type { OrderStatus } from '@/src/types';

const deliveryUpdateSchema = z.object({
  status: z.enum(['DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED']),
  note: z.string().trim().min(2, 'Please provide a brief delivery note').max(300),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody(req);
  const parsed = deliveryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid delivery status update.' },
      { status: 400 }
    );
  }

  const store = loadStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

  if (auth.authUser.role !== 'ADMIN' && order.delivery.driverId !== auth.authUser.id) {
    return Response.json(
      { error: 'This delivery is not assigned to your account.' },
      { status: 403 }
    );
  }

  const allowed = getAllowedStatusUpdates(order.status, auth.authUser.role);
  if (!allowed.includes(parsed.data.status as OrderStatus)) {
    return Response.json(
      {
        error: `Cannot move delivery from ${order.status.replace(/_/g, ' ')} to ${parsed.data.status.replace(/_/g, ' ')}.`,
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  order.status = parsed.data.status;
  order.delivery.acceptedByDriver = true;
  order.delivery.deliveryNotes = parsed.data.note;
  if (order.status === 'DELIVERED' && order.paymentMethod === 'COD') {
    order.paymentStatus = 'PAID';
    const payment = store.payments.find((p) => p.orderId === order.id);
    if (payment) {
      payment.status = 'PAID';
      payment.updatedAt = now;
    }
  }
  order.updatedAt = now;
  order.trackingHistory.push({
    id: createId('trk'),
    status: order.status,
    note: parsed.data.note,
    updatedBy: auth.authUser.fullName,
    timestamp: now,
  });

  appendNotification(store, {
    audience: 'ADMIN',
    channel: 'IN_APP',
    title: `Delivery ${order.orderNumber}: ${order.status.replace(/_/g, ' ')}`,
    message: `${auth.authUser.fullName} noted: ${parsed.data.note}`,
  });
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: auth.authUser.role,
    action: 'DELIVERY_STATUS_UPDATED',
    target: order.orderNumber,
    details: `${order.status}: ${parsed.data.note}`,
  });
  saveStore(store);

  return Response.json({ order });
}
