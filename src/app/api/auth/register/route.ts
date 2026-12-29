import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { checkRateLimit, createSession, hashPassword } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import {
  appendNotification,
  createId,
  loadStore,
  saveStore,
  toPublicUser,
} from '@/src/server/store';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  password: z.string().min(8).max(128),
  vehicleInfo: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/auth/register', 15, 60_000);
  if (limited) return limited;

  const body = await readJsonBody(req);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid registration data.' },
      { status: 400 }
    );
  }

  const store = loadStore();
  const emailLower = parsed.data.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
    return Response.json(
      { error: 'An account with this email already exists.' },
      { status: 409 }
    );
  }

  const newUser = {
    id: createId('usr'),
    email: emailLower,
    fullName: parsed.data.fullName,
    phone: normalizePhone(parsed.data.phone),
    role: 'CUSTOMER' as const,
    vehicleInfo: parsed.data.vehicleInfo || '',
    addresses: [],
    createdAt: new Date().toISOString(),
    active: true,
    passwordHash: hashPassword(parsed.data.password),
  };

  store.users.push(newUser);
  appendNotification(store, {
    audience: 'ADMIN',
    channel: 'IN_APP',
    title: 'New customer registered',
    message: `${newUser.fullName} (${newUser.email}) created a customer account.`,
  });
  saveStore(store);

  const session = createSession(newUser);
  return Response.json(
    { token: session.token, user: toPublicUser(newUser) },
    { status: 201 }
  );
}
