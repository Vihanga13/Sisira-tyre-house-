import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { hashPassword } from '@/src/server/auth';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, createId, loadStore, saveStore, toPublicUser } from '@/src/server/store';

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  role: z.enum(['DELIVERY', 'ADMIN']),
  password: z.string().min(8).max(128),
});

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid staff details.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  if (store.users.some((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase())) {
    return Response.json(
      { error: 'A staff or user account already exists for this email.' },
      { status: 409 }
    );
  }
  const staffUser = {
    id: createId('staff'),
    email: parsed.data.email.toLowerCase(),
    fullName: parsed.data.fullName,
    phone: normalizePhone(parsed.data.phone),
    role: parsed.data.role,
    addresses: [],
    createdAt: new Date().toISOString(),
    active: true,
    passwordHash: hashPassword(parsed.data.password),
  };
  store.users.push(staffUser);
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'STAFF_CREATED',
    target: staffUser.email,
    details: `Created ${staffUser.role} account for ${staffUser.fullName}.`,
  });
  saveStore(store);
  return Response.json({ staff: toPublicUser(staffUser) }, { status: 201 });
}
