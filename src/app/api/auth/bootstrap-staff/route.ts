import { z } from 'zod';
import {
  buildSessionCookie,
  checkRateLimit,
  createSession,
  hashPassword,
} from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import {
  createId,
  handlePrismaError,
  hasConfiguredAdminPasscode,
} from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const staffBootstrapSchema = z.object({
  adminPassword: z.string().min(8, 'Admin password must be at least 8 characters').max(128),
  deliveryPassword: z
    .string()
    .min(8, 'Delivery password must be at least 8 characters')
    .max(128),
  signInAs: z.enum(['ADMIN', 'DELIVERY']).default('ADMIN'),
});

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/auth/bootstrap-staff', 10, 60_000);
  if (limited) return limited;

  if (
    hasConfiguredAdminPasscode() ||
    (process.env.NODE_ENV === 'production' && process.env.ENABLE_STAFF_BOOTSTRAP !== 'true')
  ) {
    return Response.json(
      { error: 'Staff bootstrap is disabled in this environment.' },
      { status: 403 }
    );
  }

  try {
    const body = await readJsonBody(req);
    const parsed = staffBootstrapSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid setup input.' },
        { status: 400 }
      );
    }

    const [adminUser, deliveryUsers] = await Promise.all([
      prisma.user.findFirst({ where: { role: 'ADMIN' }, include: { addresses: true } }),
      prisma.user.findMany({ where: { role: 'DELIVERY' }, include: { addresses: true } }),
    ]);

    if (!adminUser) {
      return Response.json({ error: 'Admin profile record missing.' }, { status: 500 });
    }

    const adminHash = hashPassword(parsed.data.adminPassword);
    const deliveryHash = hashPassword(parsed.data.deliveryPassword);

    // Atomic one-time claim check
    const claimed = await prisma.$transaction(async (tx) => {
      const claimResult = await tx.storeSettings.updateMany({
        where: { id: 'default', staffClaimed: false },
        data: { staffClaimed: true },
      });
      if (claimResult.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: adminUser.id },
        data: { passwordHash: adminHash },
      });
      await tx.user.updateMany({
        where: { role: 'DELIVERY' },
        data: { passwordHash: deliveryHash },
      });
      await tx.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: adminUser.id,
          actorName: adminUser.fullName,
          actorRole: 'ADMIN',
          action: 'STAFF_CREDENTIALS_CLAIMED',
          target: 'AUTH',
          details: 'First-run administrator and delivery staff credentials initialized.',
        },
      });
      return true;
    });

    if (!claimed) {
      return Response.json(
        { error: 'Staff credentials have already been configured. Please sign in normally.' },
        { status: 409 }
      );
    }

    const targetUser =
      parsed.data.signInAs === 'DELIVERY' && deliveryUsers[0] ? deliveryUsers[0] : adminUser;
    const session = await createSession(targetUser);

    return Response.json(
      {
        token: session.token,
        user: mapUser(targetUser),
      },
      {
        status: 201,
        headers: {
          'Set-Cookie': buildSessionCookie(session.token, session.expiresAt),
        },
      }
    );
  } catch (err) {
    return handlePrismaError(err, 'Failed to bootstrap staff credentials.');
  }
}
