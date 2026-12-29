import { normalizePhone } from '@/src/lib/domain';
import { checkRateLimit } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder } from '@/src/server/prismaMappers';

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/orders/track', 25, 60_000);
  if (limited) return limited;

  try {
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

    const dbOrder = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: orderNumber, mode: 'insensitive' },
      },
      include: { items: true, delivery: true, trackingHistory: true },
    });

    if (!dbOrder || normalizePhone(dbOrder.customerPhone) !== phone) {
      return Response.json(
        {
          error:
            'No matching order was found for that Order ID and phone number. Please double-check your details.',
        },
        { status: 404 }
      );
    }

    const order = mapOrder(dbOrder);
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
  } catch (err) {
    return handlePrismaError(err, 'Unable to track order.');
  }
}
