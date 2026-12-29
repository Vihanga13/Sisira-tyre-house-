import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireAuthUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapAddress, mapUser } from '@/src/server/prismaMappers';

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  line1: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(16),
  isDefault: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid address.' },
        { status: 400 }
      );
    }

    const existingCount = await prisma.address.count({ where: { userId: auth.authUser.id } });
    const makeDefault = Boolean(parsed.data.isDefault) || existingCount === 0;
    const addrId = createId('addr');

    const results = await prisma.$transaction([
      ...(makeDefault
        ? [
            prisma.address.updateMany({
              where: { userId: auth.authUser.id },
              data: { isDefault: false },
            }),
          ]
        : []),
      prisma.address.create({
        data: {
          id: addrId,
          userId: auth.authUser.id,
          label: parsed.data.label,
          recipientName: parsed.data.recipientName,
          phone: normalizePhone(parsed.data.phone),
          line1: parsed.data.line1,
          city: parsed.data.city,
          district: parsed.data.district,
          postalCode: parsed.data.postalCode,
          isDefault: makeDefault,
        },
      }),
    ]);
    const created = results[results.length - 1] as Parameters<typeof mapAddress>[0];

    const updatedUser = await prisma.user.findUnique({
      where: { id: auth.authUser.id },
      include: { addresses: true },
    });

    return Response.json(
      {
        address: mapAddress(created),
        user: updatedUser ? mapUser(updatedUser) : auth.authUser,
      },
      { status: 201 }
    );
  } catch (err) {
    return handlePrismaError(err, 'Failed to save address.');
  }
}
