import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, loadStore, saveStore } from '@/src/server/store';
import type { PaymentStatus } from '@/src/types';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody<{ status?: PaymentStatus }>(req);
  const status = body?.status as PaymentStatus;
  if (!['PENDING', 'PAID', 'FAILED', 'REFUNDED'].includes(status)) {
    return Response.json({ error: 'Invalid payment status.' }, { status: 400 });
  }
  const store = loadStore();
  const payment = store.payments.find((p) => p.id === id);
  if (!payment) return Response.json({ error: 'Payment record not found.' }, { status: 404 });

  payment.status = status;
  payment.updatedAt = new Date().toISOString();
  const order = store.orders.find((o) => o.id === payment.orderId);
  if (order) {
    order.paymentStatus = status;
    order.updatedAt = payment.updatedAt;
  }
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'PAYMENT_UPDATED',
    target: payment.reference,
    details: `Payment status updated to ${status}.`,
  });
  saveStore(store);
  return Response.json({ payment });
}
