import { normalizePhone } from '@/src/lib/domain';
import { requireAuthUser } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const myPhone = normalizePhone(auth.authUser.phone);
  const orders = store.orders
    .filter(
      (o) =>
        o.userId === auth.authUser.id ||
        (o.customer.email.toLowerCase() === auth.authUser.email.toLowerCase() &&
          normalizePhone(o.customer.phone) === myPhone)
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return Response.json({ orders });
}
