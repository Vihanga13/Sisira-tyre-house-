import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, toPublicUser } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const customers = store.users
    .filter((u) => u.role === 'CUSTOMER')
    .map((u) => {
      const orders = store.orders.filter(
        (o) => o.userId === u.id || o.customer.email.toLowerCase() === u.email.toLowerCase()
      );
      const totalSpent = orders
        .filter((o) => o.status !== 'CANCELLED')
        .reduce((s, o) => s + o.total, 0);
      return {
        ...toPublicUser(u),
        orderCount: orders.length,
        totalSpent,
        orders,
      };
    });

  return Response.json({ customers });
}
