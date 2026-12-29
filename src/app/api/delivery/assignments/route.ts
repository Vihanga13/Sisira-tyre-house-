import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const isAdmin = auth.authUser.role === 'ADMIN';
  const deliveries = store.orders.filter((o) =>
    isAdmin ? Boolean(o.delivery.driverId) : o.delivery.driverId === auth.authUser.id
  );
  return Response.json({ deliveries });
}
