import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import {
  mapAuditLog,
  mapNotification,
  mapOrder,
  mapProduct,
  mapUser,
} from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [ordersDb, customersDb, productsDb, notificationsDb, auditLogsDb] = await Promise.all([
      prisma.order.findMany({
        include: { items: true, delivery: true, trackingHistory: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        include: { addresses: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        include: { brand: true, category: true, spec: true },
      }),
      prisma.notificationItem.findMany({
        where: { audience: 'ADMIN' },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }),
      prisma.auditLog.findMany({
        orderBy: { timestamp: 'desc' },
        take: 20,
      }),
    ]);

    const orders = ordersDb.map(mapOrder);
    const products = productsDb.map(mapProduct);
    const validOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'ORDER_PLACED').length;
    const confirmedOrders = orders.filter((o) =>
      [
        'ORDER_CONFIRMED',
        'PROCESSING',
        'READY_FOR_DISPATCH',
        'DISPATCHED',
        'OUT_FOR_DELIVERY',
      ].includes(o.status)
    ).length;
    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED').length;
    const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

    const revByDate = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const order of validOrders) {
      const date = order.createdAt.slice(0, 10);
      const curr = revByDate.get(date) || { date, revenue: 0, orders: 0 };
      curr.revenue += order.total;
      curr.orders += 1;
      revByDate.set(date, curr);
    }
    const salesChart = Array.from(revByDate.values()).sort((a, b) => a.date.localeCompare(b.date));

    const statusCounts: Record<string, number> = {};
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    const productSales = new Map<
      string,
      { productId: string; name: string; units: number; revenue: number }
    >();
    for (const o of validOrders) {
      for (const item of o.items) {
        const curr = productSales.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          units: 0,
          revenue: 0,
        };
        curr.units += item.quantity;
        curr.revenue += item.lineTotal;
        productSales.set(item.productId, curr);
      }
    }

    return Response.json({
      kpis: {
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        confirmedOrders,
        deliveredOrders,
        totalCustomers: customersDb.length,
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
      },
      salesChart,
      statusCounts,
      recentOrders: orders.slice(0, 8),
      recentCustomers: customersDb.map(mapUser).slice(0, 6),
      bestSellingProducts: Array.from(productSales.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5),
      lowStockProducts,
      notifications: notificationsDb.map(mapNotification),
      auditLogs: auditLogsDb.map(mapAuditLog),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to load admin overview.');
  }
}
