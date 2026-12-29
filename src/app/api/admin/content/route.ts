import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';
import { mapUser, mapWebsiteContent } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

const contentPatchSchema = z.object({
  heroHeadline: z.string().trim().min(2).max(200).optional(),
  heroSubheadline: z.string().trim().min(2).max(400).optional(),
  promoBannerText: z.string().trim().max(300).optional(),
  promoBannerActive: z.boolean().optional(),
  aboutIntro: z.string().trim().max(1500).optional(),
  aboutHistory: z.string().trim().max(1500).optional(),
  aboutMission: z.string().trim().max(1000).optional(),
  aboutVision: z.string().trim().max(1000).optional(),
  businessAddress: z.string().trim().max(300).optional(),
  businessPhone: z.string().trim().max(40).optional(),
  businessEmail: z.string().trim().email().max(160).optional(),
  whatsappNumber: z.string().trim().max(40).optional(),
  openingHours: z.string().trim().max(160).optional(),
  locationNote: z.string().trim().max(300).optional(),
  freeDeliveryThreshold: z.coerce.number().int().min(0).max(10_000_000).optional(),
  enablePayHere: z.boolean().optional(),
  enableCod: z.boolean().optional(),
  enableBankTransfer: z.boolean().optional(),
  bankTransferDetails: z.string().trim().max(600).optional(),
});

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [settings, staffDb] = await Promise.all([
      prisma.storeSettings.findUnique({
        where: { id: 'default' },
        include: { testimonials: true },
      }),
      prisma.user.findMany({
        where: { role: { not: 'CUSTOMER' } },
        include: { addresses: true },
      }),
    ]);

    return Response.json({
      content: settings ? mapWebsiteContent(settings) : null,
      staff: staffDb.map(mapUser),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load website settings.');
  }
}

export async function PUT(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await readJsonBody(req);
    const parsed = contentPatchSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || 'Invalid content settings.' },
        { status: 400 }
      );
    }

    const [updated] = await prisma.$transaction([
      prisma.storeSettings.update({
        where: { id: 'default' },
        data: parsed.data,
        include: { testimonials: true },
      }),
      prisma.auditLog.create({
        data: {
          id: createId('aud'),
          actorId: auth.authUser.id,
          actorName: auth.authUser.fullName,
          actorRole: 'ADMIN',
          action: 'WEBSITE_CONTENT_UPDATED',
          target: 'CMS',
          details: 'Updated storefront copy, contact details, or payment toggles.',
        },
      }),
    ]);

    return Response.json({ content: mapWebsiteContent(updated) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update website settings.');
  }
}
