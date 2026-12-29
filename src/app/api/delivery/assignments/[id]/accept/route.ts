import { requireRoleUser } from '@/src/server/nextAuth';
import { createId, loadStore, saveStore } from '@/src/server/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return Response.json({ error: 'Assigned order not found.' }, { status: 404 });

  if (auth.authUser.role !== 'ADMIN' && order.delivery.driverId !== auth.authUser.id) {
    return Response.json(
      { error: 'This delivery is not assigned to your account.' },
      { status: 403 }
    );
  }

  const now = new Date().toISOString();
  order.delivery.acceptedByDriver = true;
  order.updatedAt = now;
  order.trackingHistory.push({
    id: createId('trk'),
    status: order.status,
    note: `Delivery assignment accepted by ${auth.authUser.fullName}.`,
    updatedBy: auth.authUser.fullName,
    timestamp: now,
  });
  saveStore(store);

  return Response.json({ order });
}
