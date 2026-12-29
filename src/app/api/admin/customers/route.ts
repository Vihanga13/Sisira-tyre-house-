import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder, mapUser } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [customersDb, ordersDb] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        include: { addresses: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.findMany({
        include: { items: true, delivery: true, trackingHistory: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const orders = ordersDb.map(mapOrder);
    const customers = customersDb.map((u) => {
      const userOrders = orders.filter(
        (o) =>
          o.userId === u.id || o.customer.email.toLowerCase() === u.email.toLowerCase()
      );
      const totalSpent = userOrders
        .filter((o) => o.status !== 'CANCELLED')
        .reduce((s, o) => s + o.total, 0);
      return {
        ...mapUser(u),
        orderCount: userOrders.length,
        totalSpent,
        orders: userOrders,
      };
    });

    return Response.json({ customers });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load customers.');
  }
}
