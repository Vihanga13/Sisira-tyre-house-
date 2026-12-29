import { z } from 'zod';
import {
  buildSessionCookie,
  checkRateLimit,
  createSession,
  safeCompareStrings,
  verifyPassword,
} from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/auth/login', 20, 60_000);
  if (limited) return limited;

  try {
    const body = await readJsonBody(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: 'Please enter a valid email and password.' },
        { status: 400 }
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const emailLimited = await checkRateLimit(
      req,
      '/api/auth/login:email',
      8,
      60_000,
      emailLower
    );
    if (emailLimited) return emailLimited;

    const user = await prisma.user.findUnique({
      where: { email: emailLower },
      include: { addresses: true },
    });
    if (!user || !user.active) {
      return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const envAdminPass = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
    let authenticated = false;
    if (user.role === 'ADMIN' && envAdminPass) {
      authenticated = safeCompareStrings(parsed.data.password, envAdminPass);
    } else {
      authenticated = verifyPassword(parsed.data.password, user.passwordHash);
    }

    if (!authenticated) {
      return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const session = await createSession(user);
    return Response.json(
      { token: session.token, user: mapUser(user) },
      {
        headers: {
          'Set-Cookie': buildSessionCookie(session.token, session.expiresAt),
        },
      }
    );
  } catch (err) {
    return handlePrismaError(err, 'Sign in failed.');
  }
}
