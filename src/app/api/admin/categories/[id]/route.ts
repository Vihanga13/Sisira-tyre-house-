import { isSafeHttpUrl } from '@/src/lib/domain';
import { categorySchema, toSlug } from '@/src/server/adminSchemas';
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
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid category details.' }, { status: 400 });
  }
  const store = loadStore();
  const category = store.categories.find((c) => c.id === id);
  if (!category) return Response.json({ error: 'Category not found.' }, { status: 404 });
  Object.assign(category, {
    name: parsed.data.name,
    slug: toSlug(parsed.data.name),
    description: parsed.data.description,
    visible: parsed.data.visible,
    displayOrder: parsed.data.displayOrder,
    imageUrl:
      parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
        ? parsed.data.imageUrl
        : category.imageUrl,
  });
  saveStore(store);
  return Response.json({ category });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  store.categories = store.categories.filter((c) => c.id !== id);
  saveStore(store);
  return Response.json({ deleted: true });
}
