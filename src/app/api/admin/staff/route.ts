import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { hashPassword } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  role: z.enum(['DELIVERY', 'ADMIN']),
  password: z.string().min(8).max(128),
});

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid staff details.' },
        { status: 400 }
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return Response.json(
        { error: 'A staff or user account already exists for this email.' },
        { status: 409 }
      );
    }

    const now = new Date();
    const [staffUser] = await prisma.$transaction([
      prisma.user.create({
        data: {
          id: createId('staff'),
          email: emailLower,
          fullName: parsed.data.fullName,
          phone: normalizePhone(parsed.data.phone),
          role: parsed.data.role,
          active: true,
          passwordHash: hashPassword(parsed.data.password),
          createdAt: now,
        },
        include: { addresses: true },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'STAFF_CREATED',
          target: emailLower,
          details: `Created ${parsed.data.role} account for ${parsed.data.fullName}.`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({ staff: mapUser(staffUser) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, 'Failed to create staff account.');
  }
}
