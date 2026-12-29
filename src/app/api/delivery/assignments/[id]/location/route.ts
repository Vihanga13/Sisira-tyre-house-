import { z } from 'zod';
import { prisma } from '@/src/server/db';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

const gpsLocationSchema = z.object({
  enabled: z.boolean(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  accuracy: z.number().min(0).max(10000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await readJsonBody(req);
    const parsed = gpsLocationSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: 'Invalid location payload.' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { delivery: true },
    });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    if (auth.authUser.role !== 'ADMIN' && order.delivery?.driverId !== auth.authUser.id) {
      return Response.json(
        { error: 'This delivery is not assigned to your account.' },
        { status: 403 }
      );
    }

    const hasCoords =
      parsed.data.enabled &&
      typeof parsed.data.lat === 'number' &&
      typeof parsed.data.lng === 'number';

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        delivery: {
          update: {
            gpsEnabled: parsed.data.enabled,
            ...(hasCoords
              ? {
                  lastLat: parsed.data.lat,
                  lastLng: parsed.data.lng,
                  lastAccuracy: parsed.data.accuracy ?? null,
                  lastLocationUpdatedAt: new Date(),
                }
              : !parsed.data.enabled
                ? {
                    lastLat: null,
                    lastLng: null,
                    lastAccuracy: null,
                    lastLocationUpdatedAt: null,
                  }
                : {}),
          },
        },
      },
      include: { items: true, delivery: true, trackingHistory: true },
    });

    return Response.json({ order: mapOrder(updated) });
  } catch (err) {
    return handlePrismaError(err, 'Failed to update delivery location.');
  }
}
