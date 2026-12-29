import { z } from 'zod';
import {
  buildSessionCookie,
  checkRateLimit,
  createSession,
  isDemoLoginEnabled,
} from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const demoLoginSchema = z.object({
  role: z.enum(['CUSTOMER', 'ADMIN', 'DELIVERY']),
});

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/auth/demo-login', 30, 60_000);
  if (limited) return limited;

  if (!isDemoLoginEnabled()) {
    return Response.json(
      {
        error:
          'Demo sign-in is disabled in this environment. Please sign in with your credentials.',
      },
      { status: 403 }
    );
  }

  try {
    const body = await readJsonBody(req);
    const parsed = demoLoginSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid demo role requested.' }, { status: 400 });
    }

    const targetUser = await prisma.user.findFirst({
      where: { role: parsed.data.role, active: true },
      include: { addresses: true },
    });
    if (!targetUser) {
      return Response.json(
        { error: 'Demo account for this role is unavailable.' },
        { status: 404 }
      );
    }

    const session = await createSession(targetUser);
    return Response.json(
      {
        token: session.token,
        user: mapUser(targetUser),
      },
      {
        headers: {
          'Set-Cookie': buildSessionCookie(session.token, session.expiresAt),
        },
      }
    );
  } catch (err) {
    return handlePrismaError(err, 'Demo sign-in failed.');
  }
}
