import { handlePrismaError } from '@/src/server/prismaHelpers';
import { getPublicBootstrapData } from '@/src/server/storefrontQueries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getPublicBootstrapData();
    return Response.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load store bootstrap data.');
  }
}
