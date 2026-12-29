import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    await prisma.notificationItem.updateMany({
      where: { audience: 'ADMIN', read: false },
      data: { read: true },
    });
    return Response.json({ ok: true });
  } catch (err) {
    return handlePrismaError(err, 'Failed to mark notifications as read.');
  }
}
