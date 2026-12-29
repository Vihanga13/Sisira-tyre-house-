import { brandSchema, toSlug } from '@/src/server/adminSchemas';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, saveStore } from '@/src/server/store';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody(req);
  const parsed = brandSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid brand details.' }, { status: 400 });
  }
  const store = loadStore();
  const brand = store.brands.find((b) => b.id === id);
  if (!brand) return Response.json({ error: 'Brand not found.' }, { status: 404 });
  Object.assign(brand, parsed.data, { slug: toSlug(parsed.data.name) });
  saveStore(store);
  return Response.json({ brand });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  store.brands = store.brands.filter((b) => b.id !== id);
  saveStore(store);
  return Response.json({ deleted: true });
}
