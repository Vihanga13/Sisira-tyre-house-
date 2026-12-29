import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, saveStore } from '@/src/server/store';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody<{ status?: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' }>(req);
  const status = body?.status;
  if (!status || !['NEW', 'IN_PROGRESS', 'RESOLVED'].includes(status)) {
    return Response.json({ error: 'Invalid enquiry status.' }, { status: 400 });
  }
  const store = loadStore();
  const enquiry = store.enquiries.find((e) => e.id === id);
  if (!enquiry) return Response.json({ error: 'Enquiry not found.' }, { status: 404 });
  enquiry.status = status;
  saveStore(store);
  return Response.json({ enquiry });
}
