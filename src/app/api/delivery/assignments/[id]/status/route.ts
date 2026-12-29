import { z } from 'zod';
import { getAllowedStatusUpdates } from '@/src/lib/domain';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';
import type { OrderStatus } from '@/src/types';

const deliveryUpdateSchema = z.object({
  status: z.enum(['DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED']),
  note: z.string().trim().min(2, 'Please provide a brief delivery note').max(300),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = deliveryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid delivery status update.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { delivery: true },
    });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    if (auth.authUser.role !== 'ADMIN' && order.delivery?.driverId !== auth.authUser.id) {
      return Response.json(
        { error: 'This delivery is not assigned to your account.' },
        { status: 403 }
      );
    }

    const allowed = getAllowedStatusUpdates(order.status, auth.authUser.role);
    if (!allowed.includes(parsed.data.status as OrderStatus)) {
      return Response.json(
        {
          error: `Cannot move delivery from ${order.status.replace(/_/g, ' ')} to ${parsed.data.status.replace(/_/g, ' ')}.`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const markCodPaid = parsed.data.status === 'DELIVERED' && order.paymentMethod === 'COD';

    const [updatedOrder] = await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: {
          status: parsed.data.status,
          ...(markCodPaid ? { paymentStatus: 'PAID' } : {}),
          updatedAt: now,
          delivery: {
            update: {
              acceptedByDriver: true,
              deliveryNotes: parsed.data.note,
            },
          },
          trackingHistory: {
            create: {
              id: createId('trk'),
              status: parsed.data.status,
              note: parsed.data.note,
              updatedBy: auth.authUser.fullName,
              timestamp: now,
            },
          },
        },
        include: { items: true, delivery: true, trackingHistory: true },
      }),
      ...(markCodPaid
        ? [
            prisma.paymentRecord.updateMany({
              where: { orderId: order.id },
              data: {
                status: 'PAID',
                verifiedAt: now,
                verifiedBy: auth.authUser.fullName,
                updatedAt: now,
              },
            }),
          ]
        : []),
      prisma.notificationItem.create({
        data: {
          id: createId('not'),
          audience: 'ADMIN',
          channel: 'IN_APP',
          title: `Delivery ${order.orderNumber}: ${parsed.data.status.replace(/_/g, ' ')}`,
          message: `${auth.authUser.fullName} noted: ${parsed.data.note}`,
          read: false,
          createdAt: now,
        },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: auth.authUser.role,
          action: 'DELIVERY_STATUS_UPDATED',
          target: order.orderNumber,
          details: `${parsed.data.status}: ${parsed.data.note}`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({ order: mapOrder(updatedOrder) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update delivery status.');
  }
}
