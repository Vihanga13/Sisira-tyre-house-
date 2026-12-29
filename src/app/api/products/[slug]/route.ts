import { prisma } from '@/src/server/db';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapProduct } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: { brand: true, category: true, spec: true, reviews: true },
    });

    if (!product) {
      return Response.json({ error: 'Product not found.' }, { status: 404 });
    }

    const rimDiameter = product.spec?.rimDiameter;
    const relatedDb = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        available: true,
        OR: [
          { categoryId: product.categoryId },
          ...(typeof rimDiameter === 'number' ? [{ spec: { rimDiameter } }] : []),
        ],
      },
      include: { brand: true, category: true, spec: true, reviews: true },
      take: 4,
    });

    return Response.json({
      product: mapProduct(product),
      related: relatedDb.map(mapProduct),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load product details.');
  }
}
