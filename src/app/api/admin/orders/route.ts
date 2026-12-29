import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, toPublicUser } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const drivers = store.users.filter((u) => u.role === 'DELIVERY' && u.active).map(toPublicUser);
  return Response.json({ orders: store.orders, drivers });
}
