import { verifyPayHereMd5Signature } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';
import { createId, loadStore, saveStore } from '@/src/server/store';

export async function POST(req: Request) {
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  if (!merchantSecret || !merchantId) {
    return Response.json(
      { error: 'PayHere gateway credentials are not configured on the server.' },
      { status: 503 }
    );
  }

  const body = await readJsonBody<{
    order_id?: string;
    payhere_amount?: string;
    payhere_currency?: string;
    status_code?: string;
    md5sig?: string;
    payment_id?: string;
  }>(req);

  const { order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id } = body || {};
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

  const store = loadStore();
  const order = store.orders.find((o) => o.orderNumber === String(order_id));
  if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });

  const payment = store.payments.find((p) => p.orderId === order.id);
  const now = new Date().toISOString();

  if (String(status_code) === '2') {
    if (order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'PAID';
      order.paymentReference = payment_id ? String(payment_id) : order.paymentReference;
      order.status = order.status === 'ORDER_PLACED' ? 'ORDER_CONFIRMED' : order.status;
      order.updatedAt = now;
      order.trackingHistory.push({
        id: createId('trk'),
        status: order.status,
        note: 'Online PayHere payment verified.',
        updatedBy: 'PayHere Gateway',
        timestamp: now,
      });
      if (payment) {
        payment.status = 'PAID';
        payment.reference = order.paymentReference;
        payment.updatedAt = now;
      }
      saveStore(store);
    }
  } else if (String(status_code) === '-2') {
    order.paymentStatus = 'FAILED';
    order.updatedAt = now;
    if (payment) {
      payment.status = 'FAILED';
      payment.updatedAt = now;
    }
    saveStore(store);
  }

  return Response.json({ received: true });
}
