import { z } from 'zod';
import { readJsonBody, requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, saveStore } from '@/src/server/store';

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
  const auth = requireRoleUser(req, 'DELIVERY', 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await readJsonBody(req);
  const parsed = gpsLocationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid location payload.' }, { status: 400 });
  }
  const store = loadStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

  if (auth.authUser.role !== 'ADMIN' && order.delivery.driverId !== auth.authUser.id) {
    return Response.json(
      { error: 'This delivery is not assigned to your account.' },
      { status: 403 }
    );
  }

  order.delivery.gpsEnabled = parsed.data.enabled;
  if (
    parsed.data.enabled &&
    typeof parsed.data.lat === 'number' &&
    typeof parsed.data.lng === 'number'
  ) {
    order.delivery.lastLocation = {
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      accuracy: parsed.data.accuracy,
      updatedAt: new Date().toISOString(),
    };
  } else if (!parsed.data.enabled) {
    order.delivery.lastLocation = undefined;
  }
  saveStore(store);

  return Response.json({ order });
}
