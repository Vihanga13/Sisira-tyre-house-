import { normalizePhone } from '@/src/lib/domain';
import { checkRateLimit } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export async function POST(req: Request) {
  const limited = checkRateLimit(req, '/api/orders/track', 25, 60_000);
  if (limited) return limited;

  const body = await readJsonBody<{ orderNumber?: string; phone?: string }>(req);
  const orderNumber =
    typeof body?.orderNumber === 'string' ? body.orderNumber.trim().toUpperCase() : '';
  const phone = typeof body?.phone === 'string' ? normalizePhone(body.phone) : '';

  if (!orderNumber || phone.length < 7) {
    return Response.json(
      { error: 'Please enter both your Order ID and registered phone number.' },
      { status: 400 }
    );
  }

  const store = loadStore();
  const order = store.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === orderNumber && normalizePhone(o.customer.phone) === phone
  );

  if (!order) {
    return Response.json(
      {
        error:
          'No matching order was found for that Order ID and phone number. Please double-check your details.',
      },
      { status: 404 }
    );
  }

  return Response.json({
    order: {
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.deliveryFee,
      total: order.total,
      customerName: order.customer.fullName,
      deliveryAddress: `${order.customer.address}, ${order.customer.city}, ${order.customer.district} ${order.customer.postalCode}`,
      items: order.items,
      delivery: {
        driverName: order.delivery.driverName,
        estimatedDeliveryDate: order.delivery.estimatedDeliveryDate,
        deliveryNotes: order.delivery.deliveryNotes,
        gpsEnabled: order.delivery.gpsEnabled,
        lastLocation: order.delivery.gpsEnabled ? order.delivery.lastLocation : undefined,
      },
      trackingHistory: order.trackingHistory,
    },
  });
}
