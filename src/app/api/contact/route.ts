import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { checkRateLimit } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapEnquiry } from '@/src/server/prismaMappers';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/contact', 10, 60_000);
  if (limited) return limited;

  try {
    const body = await readJsonBody(req);
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all contact fields.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const enquiryId = createId('enq');
    const [enquiry] = await prisma.$transaction([
      prisma.contactEnquiry.create({
        data: {
          id: enquiryId,
          ...parsed.data,
          phone: normalizePhone(parsed.data.phone),
          status: 'NEW',
          createdAt: now,
        },
      }),
      prisma.notificationItem.create({
        data: {
          id: createId('not'),
          audience: 'ADMIN',
          channel: 'IN_APP',
          title: `New enquiry: ${parsed.data.subject}`,
          message: `${parsed.data.name} (${normalizePhone(parsed.data.phone)}) sent a contact message.`,
          read: false,
          createdAt: now,
        },
      }),
    ]);

    return Response.json({ enquiry: mapEnquiry(enquiry) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err, 'Failed to submit enquiry.');
  }
}
