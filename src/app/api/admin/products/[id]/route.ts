import { isSafeHttpUrl } from '@/src/lib/domain';
import { productSchema } from '@/src/server/adminSchemas';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import {
  mapProduct,
  SEASONALITY_TO_PRISMA,
  TYRE_TYPE_TO_PRISMA,
} from '@/src/server/prismaMappers';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product update.' },
        { status: 400 }
      );
    }

    const [existing, brand, category] = await Promise.all([
      prisma.product.findUnique({ where: { id } }),
      prisma.brand.findUnique({ where: { id: parsed.data.brandId } }),
      prisma.category.findUnique({ where: { id: parsed.data.categoryId } }),
    ]);

    if (!existing) return Response.json({ error: 'Product not found.' }, { status: 404 });
    if (!brand || !category) {
      return Response.json(
        { error: 'Selected brand or category does not exist.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const specData = {
      width: parsed.data.spec.width,
      aspectRatio: parsed.data.spec.aspectRatio,
      rimDiameter: parsed.data.spec.rimDiameter,
      loadIndex: parsed.data.spec.loadIndex,
      speedRating: parsed.data.spec.speedRating,
      tyreType: TYRE_TYPE_TO_PRISMA[parsed.data.spec.tyreType],
      vehicleCompatibility: parsed.data.spec.vehicleCompatibility,
      seasonality: SEASONALITY_TO_PRISMA[parsed.data.spec.seasonality],
      warrantyMonths: parsed.data.spec.warrantyMonths,
    };

    const [updated] = await prisma.$transaction([
      prisma.product.update({
        where: { id },
        data: {
          name: parsed.data.name,
          model: parsed.data.model,
          sku: parsed.data.sku,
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
          ...(parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl)
            ? { images: [parsed.data.imageUrl] }
            : {}),
          updatedAt: now,
          spec: {
            upsert: {
              create: specData,
              update: specData,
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
          action: 'PRODUCT_UPDATED',
          target: parsed.data.sku,
          details: `Updated product ${parsed.data.name}.`,
          timestamp: now,
        },
      }),
    ]);

    return Response.json({ product: mapProduct(updated) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update product.');
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const target = await prisma.product.findUnique({ where: { id } });
    if (!target) return Response.json({ error: 'Product not found.' }, { status: 404 });

    await prisma.$transaction([
      prisma.product.delete({ where: { id } }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'PRODUCT_DELETED',
          target: target.sku,
          details: `Deleted product ${target.name}.`,
        },
      }),
    ]);

    return Response.json({ deleted: true });
  } catch (err) {
    return handlePrismaError(err, 'Failed to delete product.');
  }
}
