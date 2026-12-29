import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, saveStore } from '@/src/server/store';

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  for (const n of store.notifications) {
    if (n.audience === 'ADMIN') n.read = true;
  }
  saveStore(store);
  return Response.json({ ok: true });
}
