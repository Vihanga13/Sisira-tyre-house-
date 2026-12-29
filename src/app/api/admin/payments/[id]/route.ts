import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapPaymentRecord } from '@/src/server/prismaMappers';

const paymentUpdateSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = paymentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid payment status.' }, { status: 400 });
    }

    const payment = await prisma.paymentRecord.findUnique({ where: { id } });
    if (!payment) return Response.json({ error: 'Payment record not found.' }, { status: 404 });

    const now = new Date();
    const status = parsed.data.status;

    const [updatedPayment] = await prisma.$transaction([
      prisma.paymentRecord.update({
        where: { id },
        data: {
          status,
          updatedAt: now,
          ...(status === 'PAID'
            ? { verifiedAt: now, verifiedBy: auth.authUser.fullName }
            : {}),
        },
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: status,
          updatedAt: now,
        },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'PAYMENT_UPDATED',
          target: payment.reference,
          details: `Payment status updated to ${status}.`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({ payment: mapPaymentRecord(updatedPayment) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update payment.');
  }
}
