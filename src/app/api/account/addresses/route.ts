import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { readJsonBody, requireAuthUser } from '@/src/server/nextAuth';
import { createId, findUserById, loadStore, saveStore, toPublicUser } from '@/src/server/store';

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  line1: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(16),
  isDefault: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid address.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const user = findUserById(store, auth.authUser.id);
  if (!user) return Response.json({ error: 'Account not found.' }, { status: 404 });

  const makeDefault = parsed.data.isDefault || user.addresses.length === 0;
  if (makeDefault) {
    for (const a of user.addresses) a.isDefault = false;
  }
  const addr = {
    id: createId('addr'),
    ...parsed.data,
    phone: normalizePhone(parsed.data.phone),
    isDefault: makeDefault,
  };
  user.addresses.push(addr);
  saveStore(store);

  return Response.json({ address: addr, user: toPublicUser(user) }, { status: 201 });
}
