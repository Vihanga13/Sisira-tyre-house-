import { prisma } from '@/src/server/db';
import { requireAuthUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const dbOrders = await prisma.order.findMany({
      where: { userId: auth.authUser.id },
      include: { items: true, delivery: true, trackingHistory: true },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json({ orders: dbOrders.map(mapOrder) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load orders.');
  }
}
