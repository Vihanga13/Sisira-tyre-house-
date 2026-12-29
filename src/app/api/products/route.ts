import { handlePrismaError } from '@/src/server/prismaHelpers';
import { getPublicProductsPage } from '@/src/server/storefrontQueries';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const parseNum = (v: string | null) => {
      if (!v || !v.trim()) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const sortParam = searchParams.get('sortBy');
    const data = await getPublicProductsPage({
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
      page: parseNum(searchParams.get('page')) ?? 1,
      pageSize: parseNum(searchParams.get('pageSize')) ?? 12,
    });

    return Response.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120',
      },
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load products.');
  }
}
