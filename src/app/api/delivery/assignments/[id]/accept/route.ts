import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { delivery: true },
    });
    if (!order) return Response.json({ error: 'Assigned order not found.' }, { status: 404 });

    if (auth.authUser.role !== 'ADMIN' && order.delivery?.driverId !== auth.authUser.id) {
      return Response.json(
        { error: 'This delivery is not assigned to your account.' },
        { status: 403 }
      );
    }

    const now = new Date();
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        updatedAt: now,
        delivery: {
          update: { acceptedByDriver: true },
        },
        trackingHistory: {
          create: {
            id: createId('trk'),
            status: order.status,
            note: `Delivery assignment accepted by ${auth.authUser.fullName}.`,
            updatedBy: auth.authUser.fullName,
            timestamp: now,
          },
        },
      },
      include: { items: true, delivery: true, trackingHistory: true },
    });

    return Response.json({ order: mapOrder(updated) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to accept delivery.');
  }
}
