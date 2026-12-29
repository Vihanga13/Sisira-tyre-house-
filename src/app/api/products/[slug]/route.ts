import { handlePrismaError } from '@/src/server/prismaHelpers';
import { getPublicProductBySlug } from '@/src/server/storefrontQueries';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getPublicProductBySlug(slug);
    if (!data) {
      return Response.json({ error: 'Product not found.' }, { status: 404 });
    }

    return Response.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load product details.');
  }
}
