import { isSafeHttpUrl } from '@/src/lib/domain';
import { categorySchema, toSlug } from '@/src/server/adminSchemas';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { ASSET_IMAGES } from '@/src/server/seedData';
import { createId, loadStore, saveStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  return Response.json({ categories: loadStore().categories });
}

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid category.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const category = {
    id: createId('cat'),
    slug: toSlug(parsed.data.name),
    name: parsed.data.name,
    description: parsed.data.description,
    imageUrl:
      parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
        ? parsed.data.imageUrl
        : ASSET_IMAGES.car,
    visible: parsed.data.visible,
    displayOrder: parsed.data.displayOrder,
  };
  store.categories.push(category);
  saveStore(store);
  return Response.json({ category }, { status: 201 });
}
