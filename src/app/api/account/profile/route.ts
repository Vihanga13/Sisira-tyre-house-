import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireAuthUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  vehicleInfo: z.string().trim().max(120).optional(),
});

export async function PUT(req: Request) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile fields.' },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: auth.authUser.id },
      data: {
        fullName: parsed.data.fullName,
        phone: normalizePhone(parsed.data.phone),
        vehicleInfo: parsed.data.vehicleInfo ?? '',
      },
      include: { addresses: true },
    });

    return Response.json({ user: mapUser(updated) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update profile.');
  }
}
