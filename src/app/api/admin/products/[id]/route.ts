import { isSafeHttpUrl } from '@/src/lib/domain';
import { productSchema } from '@/src/server/adminSchemas';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { appendAuditLog, loadStore, saveStore } from '@/src/server/store';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody(req);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid product update.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) return Response.json({ error: 'Product not found.' }, { status: 404 });

  const brand = store.brands.find((b) => b.id === parsed.data.brandId);
  const category = store.categories.find((c) => c.id === parsed.data.categoryId);
  if (!brand || !category) {
    return Response.json(
      { error: 'Selected brand or category does not exist.' },
      { status: 400 }
    );
  }

  product.name = parsed.data.name;
  product.model = parsed.data.model;
  product.sku = parsed.data.sku;
  product.brandId = brand.id;
  product.brandName = brand.name;
  product.categoryId = category.id;
  product.categoryName = category.name;
  product.description = parsed.data.description;
  product.regularPrice = parsed.data.regularPrice;
  product.discountPrice = parsed.data.discountPrice ?? undefined;
  product.stock = parsed.data.stock;
  product.lowStockThreshold = parsed.data.lowStockThreshold;
  product.available = parsed.data.available;
  product.featured = parsed.data.featured;
  product.bestSeller = parsed.data.bestSeller;
  product.spec = parsed.data.spec;
  if (parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)) {
    product.images = [parsed.data.imageUrl];
  }
  product.updatedAt = new Date().toISOString();

  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'PRODUCT_UPDATED',
    target: product.sku,
    details: `Updated product ${product.name}.`,
  });
  saveStore(store);

  return Response.json({ product });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const store = loadStore();
  const target = store.products.find((p) => p.id === id);
  if (!target) return Response.json({ error: 'Product not found.' }, { status: 404 });

  store.products = store.products.filter((p) => p.id !== id);
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'PRODUCT_DELETED',
    target: target.sku,
    details: `Deleted product ${target.name}.`,
  });
  saveStore(store);

  return Response.json({ deleted: true });
}
