import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import {
  buildSessionCookie,
  checkRateLimit,
  createSession,
  hashPassword,
} from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser } from '@/src/server/prismaMappers';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  password: z.string().min(8).max(128),
  vehicleInfo: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/auth/register', 15, 60_000);
  if (limited) return limited;

  try {
    const body = await readJsonBody(req);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data.' },
        { status: 400 }
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return Response.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const now = new Date();
    const [newUser] = await prisma.$transaction([
      prisma.user.create({
        data: {
          id: createId('usr'),
          email: emailLower,
          fullName: parsed.data.fullName,
          phone: normalizePhone(parsed.data.phone),
          role: 'CUSTOMER',
          vehicleInfo: parsed.data.vehicleInfo || '',
          active: true,
          passwordHash: hashPassword(parsed.data.password),
          createdAt: now,
        },
        include: { addresses: true },
      }),
      prisma.notificationItem.create({
        data: {
          id: createId('not'),
          audience: 'ADMIN',
          channel: 'IN_APP',
          title: 'New customer registered',
          message: `${parsed.data.fullName} (${emailLower}) created a customer account.`,
          read: false,
          createdAt: now,
        },
      }),
    ]);

    const session = await createSession(newUser);
    return Response.json(
      { token: session.token, user: mapUser(newUser) },
      {
        status: 201,
        headers: {
          'Set-Cookie': buildSessionCookie(session.token, session.expiresAt),
        },
      }
    );
  } catch (err) {
    return handlePrismaError(err, 'Registration failed.');
  }
}
