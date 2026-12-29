import { requireAuthUser } from '@/src/server/nextAuth';
import { findUserById, loadStore, saveStore, toPublicUser } from '@/src/server/store';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  const user = findUserById(store, auth.authUser.id);
  if (!user) return Response.json({ error: 'Account not found.' }, { status: 404 });

  const before = user.addresses.length;
  user.addresses = user.addresses.filter((a) => a.id !== id);
  if (user.addresses.length === before) {
    return Response.json({ error: 'Address not found.' }, { status: 404 });
  }
  if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
    user.addresses[0].isDefault = true;
  }
  saveStore(store);

  return Response.json({ user: toPublicUser(user) });
}
