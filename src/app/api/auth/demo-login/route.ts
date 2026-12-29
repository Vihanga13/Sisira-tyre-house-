import { z } from 'zod';
import { checkRateLimit, createSession } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import { hasConfiguredAdminPasscode, loadStore, toPublicUser } from '@/src/server/store';

const demoLoginSchema = z.object({
  role: z.enum(['CUSTOMER', 'ADMIN', 'DELIVERY']),
});

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/auth/demo-login', 30, 60_000);
  if (limited) return limited;

  if (hasConfiguredAdminPasscode()) {
    return Response.json(
      {
        error:
          'Demo sign-in is disabled while server passcodes are configured. Please sign in with credentials.',
      },
      { status: 403 }
    );
  }

  const body = await readJsonBody(req);
  const parsed = demoLoginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid demo role requested.' }, { status: 400 });
  }

  const store = loadStore();
  const targetUser = store.users.find((u) => u.role === parsed.data.role && u.active);
  if (!targetUser) {
    return Response.json(
      { error: 'Demo account for this role is unavailable.' },
      { status: 404 }
    );
  }

  const session = createSession(targetUser);
  return Response.json({
    token: session.token,
    user: toPublicUser(targetUser),
  });
}
