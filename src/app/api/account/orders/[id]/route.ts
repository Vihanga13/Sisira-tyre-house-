import { normalizePhone } from '@/src/lib/domain';
import { requireAuthUser } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  const order = store.orders.find((o) => o.id === id || o.orderNumber === id);
  if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

  const isOwner =
    order.userId === auth.authUser.id ||
    (order.customer.email.toLowerCase() === auth.authUser.email.toLowerCase() &&
      normalizePhone(order.customer.phone) === normalizePhone(auth.authUser.phone));
  if (!isOwner && auth.authUser.role !== 'ADMIN') {
    return Response.json(
      { error: 'You do not have access to this order.' },
      { status: 403 }
    );
  }
  return Response.json({ order });
}
