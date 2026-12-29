import { filterAndSortProducts } from '@/src/lib/domain';
import { prisma } from '@/src/server/db';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapProduct } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const parseNum = (v: string | null) => {
      if (!v || !v.trim()) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const page = Math.max(1, parseNum(searchParams.get('page')) ?? 1);
    const pageSize = Math.min(48, Math.max(1, parseNum(searchParams.get('pageSize')) ?? 12));

    const dbProducts = await prisma.product.findMany({
      include: { brand: true, category: true, spec: true, reviews: true },
    });
    const products = dbProducts.map(mapProduct);

    const sortParam = searchParams.get('sortBy');
    const results = filterAndSortProducts(products, {
      search: searchParams.get('search') ?? undefined,
      brandId: searchParams.get('brandId') ?? undefined,
      categoryId: searchParams.get('categoryId') ?? undefined,
      width: parseNum(searchParams.get('width')),
      aspectRatio: parseNum(searchParams.get('aspectRatio')),
      rimDiameter: parseNum(searchParams.get('rimDiameter')),
      minPrice: parseNum(searchParams.get('minPrice')),
      maxPrice: parseNum(searchParams.get('maxPrice')),
      inStockOnly: searchParams.get('inStockOnly') === 'true',
      offersOnly: searchParams.get('offersOnly') === 'true',
      sortBy: sortParam
        ? (sortParam as 'price_asc' | 'price_desc' | 'newest' | 'popular' | 'bestsellers')
        : 'popular',
    });

    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const items = results.slice(start, start + pageSize);

    return Response.json({
      items,
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load products.');
  }
}
