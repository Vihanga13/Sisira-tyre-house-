import { prisma } from '@/src/server/db';
import { requireAuthUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const deleted = await prisma.address.deleteMany({
      where: { id, userId: auth.authUser.id },
    });
    if (deleted.count === 0) {
      return Response.json({ error: 'Address not found.' }, { status: 404 });
    }

    const remaining = await prisma.address.findMany({
      where: { userId: auth.authUser.id },
    });
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      await prisma.address.update({
        where: { id: remaining[0].id },
        data: { isDefault: true },
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: auth.authUser.id },
      include: { addresses: true },
    });

    return Response.json({ user: updatedUser ? mapUser(updatedUser) : auth.authUser });
  } catch (err) {
    return handlePrismaError(err, 'Failed to delete address.');
  }
}
