import { isSafeHttpUrl } from '@/src/lib/domain';
import { productSchema, toSlug } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import {
  mapBrand,
  mapCategory,
  mapProduct,
  SEASONALITY_TO_PRISMA,
  TYRE_TYPE_TO_PRISMA,
} from '@/src/server/prismaMappers';
import { ASSET_IMAGES } from '@/src/server/seedData';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [productsDb, brandsDb, categoriesDb] = await Promise.all([
      prisma.product.findMany({
        include: { brand: true, category: true, spec: true, reviews: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.brand.findMany(),
      prisma.category.findMany({ orderBy: { displayOrder: 'asc' } }),
    ]);

    return Response.json({
      products: productsDb.map(mapProduct),
      brands: brandsDb.map(mapBrand),
      categories: categoriesDb.map(mapCategory),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load admin products.');
  }
}

export async function POST(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product details.' },
        { status: 400 }
      );
    }

    const [brand, category] = await Promise.all([
      prisma.brand.findUnique({ where: { id: parsed.data.brandId } }),
      prisma.category.findUnique({ where: { id: parsed.data.categoryId } }),
    ]);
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
    const now = new Date();
    const slug = `${toSlug(parsed.data.name)}-${parsed.data.spec.width}-${parsed.data.spec.aspectRatio}-r${parsed.data.spec.rimDiameter}-${Date.now().toString(36).slice(-3)}`;

    const [product] = await prisma.$transaction([
      prisma.product.create({
        data: {
          id: createId('prod'),
          slug,
          sku: parsed.data.sku,
          name: parsed.data.name,
          model: parsed.data.model,
          brandId: brand.id,
          categoryId: category.id,
          description: parsed.data.description,
          regularPrice: parsed.data.regularPrice,
          discountPrice: parsed.data.discountPrice ?? null,
          stock: parsed.data.stock,
          lowStockThreshold: parsed.data.lowStockThreshold,
          available: parsed.data.available,
          featured: parsed.data.featured,
          bestSeller: parsed.data.bestSeller,
          images: [img],
          rating: 4.8,
          reviewCount: 0,
          createdAt: now,
          updatedAt: now,
          spec: {
            create: {
              width: parsed.data.spec.width,
              aspectRatio: parsed.data.spec.aspectRatio,
              rimDiameter: parsed.data.spec.rimDiameter,
              loadIndex: parsed.data.spec.loadIndex,
              speedRating: parsed.data.spec.speedRating,
              tyreType: TYRE_TYPE_TO_PRISMA[parsed.data.spec.tyreType],
              vehicleCompatibility: parsed.data.spec.vehicleCompatibility,
              seasonality: SEASONALITY_TO_PRISMA[parsed.data.spec.seasonality],
              warrantyMonths: parsed.data.spec.warrantyMonths,
            },
          },
        },
        include: { brand: true, category: true, spec: true, reviews: true },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'PRODUCT_CREATED',
          target: parsed.data.sku,
          details: `Added product ${parsed.data.name} at LKR ${parsed.data.regularPrice}.`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({ product: mapProduct(product) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, 'Failed to create product.');
  }
}
