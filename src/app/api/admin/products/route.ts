import { isSafeHttpUrl } from '@/src/lib/domain';
import { productSchema, toSlug } from '@/src/server/adminSchemas';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { ASSET_IMAGES } from '@/src/server/seedData';
import { appendAuditLog, createId, loadStore, saveStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  return Response.json({
    products: store.products,
    brands: store.brands,
    categories: store.categories,
  });
}

export async function POST(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const body = await readJsonBody(req);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid product details.' },
      { status: 400 }
    );
  }
  const store = loadStore();
  const brand = store.brands.find((b) => b.id === parsed.data.brandId);
  const category = store.categories.find((c) => c.id === parsed.data.categoryId);
  if (!brand || !category) {
    return Response.json(
      { error: 'Selected brand or category does not exist.' },
      { status: 400 }
    );
  }

  const img =
    parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
      ? parsed.data.imageUrl
      : category.imageUrl || ASSET_IMAGES.car;
  const now = new Date().toISOString();
  const slug = `${toSlug(parsed.data.name)}-${parsed.data.spec.width}-${parsed.data.spec.aspectRatio}-r${parsed.data.spec.rimDiameter}-${Date.now().toString(36).slice(-3)}`;

  const product = {
    id: createId('prod'),
    slug,
    sku: parsed.data.sku,
    name: parsed.data.name,
    model: parsed.data.model,
    brandId: brand.id,
    brandName: brand.name,
    categoryId: category.id,
    categoryName: category.name,
    description: parsed.data.description,
    regularPrice: parsed.data.regularPrice,
    discountPrice: parsed.data.discountPrice ?? undefined,
    stock: parsed.data.stock,
    lowStockThreshold: parsed.data.lowStockThreshold,
    available: parsed.data.available,
    featured: parsed.data.featured,
    bestSeller: parsed.data.bestSeller,
    images: [img],
    spec: parsed.data.spec,
    rating: 4.8,
    reviewCount: 0,
    reviews: [],
    createdAt: now,
    updatedAt: now,
  };

  store.products.unshift(product);
  appendAuditLog(store, {
    actorId: auth.authUser.id,
    actorName: auth.authUser.fullName,
    actorRole: 'ADMIN',
    action: 'PRODUCT_CREATED',
    target: product.sku,
    details: `Added product ${product.name} at LKR ${product.regularPrice}.`,
  });
  saveStore(store);

  return Response.json({ product }, { status: 201 });
}
