import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  return Response.json({
    products: store.products,
    transactions: store.inventoryTransactions,
  });
}
