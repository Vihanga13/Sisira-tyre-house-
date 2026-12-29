import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapInventoryTransaction, mapProduct } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [productsDb, transactionsDb] = await Promise.all([
      prisma.product.findMany({
        include: { brand: true, category: true, spec: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.inventoryTransaction.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return Response.json({
      products: productsDb.map(mapProduct),
      transactions: transactionsDb.map(mapInventoryTransaction),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load inventory.');
  }
}
