import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapEnquiry } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const enquiries = await prisma.contactEnquiry.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return Response.json({ enquiries: enquiries.map(mapEnquiry) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load enquiries.');
  }
}
