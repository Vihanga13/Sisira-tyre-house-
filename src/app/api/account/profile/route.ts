import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { readJsonBody, requireAuthUser } from '@/src/server/nextAuth';
import { findUserById, loadStore, saveStore, toPublicUser } from '@/src/server/store';

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  vehicleInfo: z.string().trim().max(120).optional(),
});

export async function PUT(req: Request) {
  const auth = requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile fields.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const user = findUserById(store, auth.authUser.id);
  if (!user) return Response.json({ error: 'Account not found.' }, { status: 404 });

  user.fullName = parsed.data.fullName;
  user.phone = normalizePhone(parsed.data.phone);
  user.vehicleInfo = parsed.data.vehicleInfo ?? '';
  saveStore(store);

  return Response.json({ user: toPublicUser(user) });
}
