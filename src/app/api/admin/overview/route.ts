import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore, toPublicUser } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const validOrders = store.orders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = store.orders.filter((o) => o.status === 'ORDER_PLACED').length;
  const confirmedOrders = store.orders.filter((o) =>
    ['ORDER_CONFIRMED', 'PROCESSING', 'READY_FOR_DISPATCH', 'DISPATCHED', 'OUT_FOR_DELIVERY'].includes(
      o.status
    )
  ).length;
  const deliveredOrders = store.orders.filter((o) => o.status === 'DELIVERED').length;
  const lowStockProducts = store.products.filter((p) => p.stock <= p.lowStockThreshold);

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
  for (const o of store.orders) {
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
      totalOrders: store.orders.length,
      pendingOrders,
      confirmedOrders,
      deliveredOrders,
      totalCustomers: store.users.filter((u) => u.role === 'CUSTOMER').length,
      totalProducts: store.products.length,
      lowStockCount: lowStockProducts.length,
    },
    salesChart,
    statusCounts,
    recentOrders: store.orders.slice(0, 8),
    recentCustomers: store.users
      .filter((u) => u.role === 'CUSTOMER')
      .map(toPublicUser)
      .slice(0, 6),
    bestSellingProducts: Array.from(productSales.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5),
    lowStockProducts,
    notifications: store.notifications.filter((n) => n.audience === 'ADMIN').slice(0, 12),
    auditLogs: store.auditLogs.slice(0, 20),
  });
}
