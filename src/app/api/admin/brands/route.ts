import { brandSchema, toSlug } from '@/src/server/adminSchemas';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, createId, loadStore, saveStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  return Response.json({ brands: loadStore().brands });
}

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = brandSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid brand.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const brand = {
    id: createId('brand'),
    slug: toSlug(parsed.data.name),
    ...parsed.data,
  };
  store.brands.push(brand);
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'BRAND_CREATED',
    target: brand.name,
    details: `Created brand ${brand.name}.`,
  });
  saveStore(store);
  return Response.json({ brand }, { status: 201 });
}
