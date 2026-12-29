import { verifyPayHereMd5Signature } from '@/src/server/auth';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { createId, handlePrismaError } from '@/src/server/prismaHelpers';

export async function POST(req: Request) {
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  if (!merchantSecret || !merchantId) {
    return Response.json(
      { error: 'PayHere gateway credentials are not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    const body = await readJsonBody<{
      order_id?: string;
      payhere_amount?: string;
      payhere_currency?: string;
      status_code?: string;
      md5sig?: string;
      payment_id?: string;
    }>(req);

    const { order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id } =
      body || {};
    if (!order_id || !payhere_amount || !payhere_currency || !status_code || !md5sig) {
      return Response.json(
        { error: 'Missing required PayHere notification parameters.' },
        { status: 400 }
      );
    }

    const valid = verifyPayHereMd5Signature({
      merchantId,
      orderId: String(order_id),
      payhereAmount: String(payhere_amount),
      payhereCurrency: String(payhere_currency),
      statusCode: String(status_code),
      md5sig: String(md5sig),
      merchantSecret,
    });
    if (!valid) {
      return Response.json({ error: 'Invalid PayHere checksum signature.' }, { status: 403 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber: String(order_id) },
      include: { payments: true },
    });
    if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

    const payment = order.payments[0];
    const now = new Date();

    if (String(status_code) === '2') {
      if (order.paymentStatus !== 'PAID') {
        const nextRef = payment_id ? String(payment_id) : order.paymentReference;
        const nextStatus = order.status === 'ORDER_PLACED' ? 'ORDER_CONFIRMED' : order.status;

        await prisma.$transaction([
          prisma.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'PAID',
              paymentReference: nextRef,
              status: nextStatus,
              updatedAt: now,
              trackingHistory: {
                create: {
                  id: createId('trk'),
                  status: nextStatus,
                  note: 'Online PayHere payment verified.',
                  updatedBy: 'PayHere Gateway',
                  timestamp: now,
                },
              },
            },
          }),
          ...(payment
            ? [
                prisma.paymentRecord.update({
                  where: { id: payment.id },
                  data: {
                    status: 'PAID',
                    reference: nextRef,
                    verifiedAt: now,
                    verifiedBy: 'PayHere Gateway',
                    updatedAt: now,
                  },
                }),
              ]
            : []),
        ]);
      }
    } else if (String(status_code) === '-2') {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: 'FAILED', updatedAt: now },
        }),
        ...(payment
          ? [
              prisma.paymentRecord.update({
                where: { id: payment.id },
                data: { status: 'FAILED', updatedAt: now },
              }),
            ]
          : []),
      ]);
    }

    return Response.json({ received: true });
  } catch (err) {
    return handlePrismaError(err, 'Failed to process PayHere notification.');
  }
}
