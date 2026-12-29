import { prisma } from '@/src/server/db';
import { requireAuthUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id }] },
      include: { items: true, delivery: true, trackingHistory: true },
    });

    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    const isOwner = order.userId === auth.authUser.id;
    if (!isOwner && auth.authUser.role !== 'ADMIN') {
      return Response.json({ error: 'You do not have access to this order.' }, { status: 403 });
    }

    return Response.json({ order: mapOrder(order) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load order.');
  }
}
