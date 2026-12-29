import { prisma } from '@/src/server/db';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import {
  mapBrand,
  mapCategory,
  mapProduct,
  mapWebsiteContent,
} from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [categories, brands, activeProducts, specs, settings] = await Promise.all([
      prisma.category.findMany({
        where: { visible: true },
        orderBy: { displayOrder: 'asc' },
      }),
      prisma.brand.findMany({
        where: { visible: true },
      }),
      prisma.product.findMany({
        where: { available: true },
        include: { brand: true, category: true, spec: true, reviews: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productSpec.findMany({
        select: { width: true, aspectRatio: true, rimDiameter: true },
      }),
      prisma.storeSettings.findUnique({
        where: { id: 'default' },
        include: { testimonials: true },
      }),
    ]);

    const mappedProducts = activeProducts.map(mapProduct);
    const widths = Array.from(new Set(specs.map((s) => s.width))).sort((a, b) => a - b);
    const aspectRatios = Array.from(new Set(specs.map((s) => s.aspectRatio))).sort((a, b) => a - b);
    const rimDiameters = Array.from(new Set(specs.map((s) => s.rimDiameter))).sort((a, b) => a - b);

    return Response.json({
      categories: categories.map(mapCategory),
      brands: brands.map(mapBrand),
      featuredProducts: mappedProducts.filter((p) => p.featured).slice(0, 6),
      bestSellers: mappedProducts.filter((p) => p.bestSeller).slice(0, 6),
      specialOffers: mappedProducts
        .filter((p) => p.discountPrice && p.discountPrice < p.regularPrice)
        .slice(0, 6),
      content: settings ? mapWebsiteContent(settings) : null,
      tyreSpecsIndex: { widths, aspectRatios, rimDiameters },
      payHereConfigured: Boolean(
        process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET
      ),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load store bootstrap data.');
  }
}
