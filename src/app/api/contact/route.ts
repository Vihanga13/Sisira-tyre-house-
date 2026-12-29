import { z } from 'zod';
import { normalizePhone } from '@/src/lib/domain';
import { checkRateLimit } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import { appendNotification, createId, loadStore, saveStore } from '@/src/server/store';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/contact', 10, 60_000);
  if (limited) return limited;

  const body = await readJsonBody(req);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Please complete all contact fields.' },
      { status: 400 }
    );
  }

  const store = loadStore();
  const enquiry = {
    id: createId('enq'),
    ...parsed.data,
    phone: normalizePhone(parsed.data.phone),
    status: 'NEW' as const,
    createdAt: new Date().toISOString(),
  };
  store.enquiries.unshift(enquiry);
  appendNotification(store, {
    audience: 'ADMIN',
    channel: 'IN_APP',
    title: `New enquiry: ${enquiry.subject}`,
    message: `${enquiry.name} (${enquiry.phone}) sent a contact message.`,
  });
  saveStore(store);

  return Response.json({ enquiry }, { status: 201 });
}
