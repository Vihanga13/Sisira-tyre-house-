import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const isAdmin = auth.authUser.role === 'ADMIN';
    const deliveries = await prisma.order.findMany({
      where: {
        delivery: isAdmin
          ? { driverId: { not: null } }
          : { driverId: auth.authUser.id },
      },
      include: { items: true, delivery: true, trackingHistory: true },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json({ deliveries: deliveries.map(mapOrder) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load delivery assignments.');
  }
}
