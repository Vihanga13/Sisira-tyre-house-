import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapPaymentRecord } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const payments = await prisma.paymentRecord.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return Response.json({ payments: payments.map(mapPaymentRecord) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load payments.');
  }
}
