import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder, mapUser } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [ordersDb, driversDb] = await Promise.all([
      prisma.order.findMany({
        include: { items: true, delivery: true, trackingHistory: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'DELIVERY', active: true },
        include: { addresses: true },
      }),
    ]);

    return Response.json({
      orders: ordersDb.map(mapOrder),
      drivers: driversDb.map(mapUser),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load orders.');
  }
}
