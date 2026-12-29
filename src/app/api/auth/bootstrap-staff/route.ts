import { z } from 'zod';
import { checkRateLimit, createSession, hashPassword } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import {
  appendAuditLog,
  isStaffSetupRequired,
  loadStore,
  saveStore,
  toPublicUser,
} from '@/src/server/store';

const staffBootstrapSchema = z.object({
  adminPassword: z.string().min(8, 'Admin password must be at least 8 characters').max(128),
  deliveryPassword: z
    .string()
    .min(8, 'Delivery password must be at least 8 characters')
    .max(128),
  signInAs: z.enum(['ADMIN', 'DELIVERY']).default('ADMIN'),
});

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/auth/bootstrap-staff', 10, 60_000);
  if (limited) return limited;

  const store = loadStore();
  if (!isStaffSetupRequired(store)) {
    return Response.json(
      { error: 'Staff credentials have already been configured. Please sign in normally.' },
      { status: 409 }
    );
  }

  const body = await readJsonBody(req);
  const parsed = staffBootstrapSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid setup input.' },
      { status: 400 }
    );
  }

  const adminUser = store.users.find((u) => u.role === 'ADMIN');
  const deliveryUsers = store.users.filter((u) => u.role === 'DELIVERY');
  if (!adminUser) {
    return Response.json({ error: 'Admin profile record missing.' }, { status: 500 });
  }

  adminUser.passwordHash = hashPassword(parsed.data.adminPassword);
  const deliveryHash = hashPassword(parsed.data.deliveryPassword);
  for (const driver of deliveryUsers) {
    driver.passwordHash = deliveryHash;
  }
  store.staffClaimed = true;

  appendAuditLog(store, {
    actorId: adminUser.id,
    actorName: adminUser.fullName,
    actorRole: 'ADMIN',
    action: 'STAFF_CREDENTIALS_CLAIMED',
    target: 'AUTH',
    details: 'First-run administrator and delivery staff credentials initialized.',
  });
  saveStore(store);

  const targetUser =
    parsed.data.signInAs === 'DELIVERY' && deliveryUsers[0] ? deliveryUsers[0] : adminUser;
  const session = createSession(targetUser);
  return Response.json(
    {
      token: session.token,
      user: toPublicUser(targetUser),
    },
    { status: 201 }
  );
}
