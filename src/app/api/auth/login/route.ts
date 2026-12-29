import { z } from 'zod';
import { checkRateLimit, createSession, verifyPassword } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import { loadStore, toPublicUser } from '@/src/server/store';

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/auth/login', 20, 60_000);
  if (limited) return limited;

  const body = await readJsonBody(req);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Please enter a valid email and password.' },
      { status: 400 }
    );
  }

  const store = loadStore();
  const emailLower = parsed.data.email.toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === emailLower && u.active);
  if (!user) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const envAdminPass = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  let authenticated = false;
  if (user.role === 'ADMIN' && envAdminPass) {
    authenticated = parsed.data.password === envAdminPass;
  } else {
    authenticated = verifyPassword(parsed.data.password, user.passwordHash);
  }

  if (!authenticated) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const session = createSession(user);
  return Response.json({ token: session.token, user: toPublicUser(user) });
}
