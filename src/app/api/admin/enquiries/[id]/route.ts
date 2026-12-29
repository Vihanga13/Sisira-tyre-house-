import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapEnquiry } from '@/src/server/prismaMappers';

const enquiryUpdateSchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = enquiryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid enquiry status.' }, { status: 400 });
    }

    const enquiry = await prisma.contactEnquiry.update({
      where: { id },
      data: { status: parsed.data.status },
    });
    return Response.json({ enquiry: mapEnquiry(enquiry) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update enquiry.');
  }
}
