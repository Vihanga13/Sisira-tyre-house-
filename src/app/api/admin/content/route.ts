import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, loadStore, saveStore, toPublicUser } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  return Response.json({
    content: store.websiteContent,
    staff: store.users.filter((u) => u.role !== 'CUSTOMER').map(toPublicUser),
  });
}

export async function PUT(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const patch = await readJsonBody<Record<string, unknown>>(req);
  store.websiteContent = {
    ...store.websiteContent,
    ...patch,
    freeDeliveryThreshold:
      Number(patch.freeDeliveryThreshold ?? store.websiteContent.freeDeliveryThreshold) || 75000,
  };
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'WEBSITE_CONTENT_UPDATED',
    target: 'CMS',
    details: 'Updated storefront copy, contact details, or payment toggles.',
  });
  saveStore(store);
  return Response.json({ content: store.websiteContent });
}
