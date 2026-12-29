import { requireRoleUser } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  const store = loadStore();
  const activeOrders = store.orders.filter((o) => o.status !== 'CANCELLED');

  const byCategory = new Map<string, { category: string; units: number; revenue: number }>();
  const byBrand = new Map<string, { brand: string; units: number; revenue: number }>();
  for (const order of activeOrders) {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      const catName = prod?.categoryName || 'Other';
      const c = byCategory.get(catName) || { category: catName, units: 0, revenue: 0 };
      c.units += item.quantity;
      c.revenue += item.lineTotal;
      byCategory.set(catName, c);

      const b = byBrand.get(item.brandName) || { brand: item.brandName, units: 0, revenue: 0 };
      b.units += item.quantity;
      b.revenue += item.lineTotal;
      byBrand.set(item.brandName, b);
    }
  }

  const totalStockValue = store.products.reduce(
    (sum, p) => sum + p.stock * (p.discountPrice ?? p.regularPrice),
    0
  );

  return Response.json({
    summary: {
      totalRevenue: activeOrders.reduce((s, o) => s + o.total, 0),
      averageOrderValue: activeOrders.length
        ? Math.round(activeOrders.reduce((s, o) => s + o.total, 0) / activeOrders.length)
        : 0,
      totalUnitsSold: activeOrders.reduce(
        (s, o) => s + o.items.reduce((is, i) => is + i.quantity, 0),
        0
      ),
      totalStockValue,
      deliveryCompletionRate: store.orders.length
        ? Math.round(
            (store.orders.filter((o) => o.status === 'DELIVERED').length / store.orders.length) *
              100
          )
        : 0,
    },
    byCategory: Array.from(byCategory.values()),
    byBrand: Array.from(byBrand.values()),
    orders: store.orders,
    inventory: store.products.map((p) => ({
      sku: p.sku,
      name: p.name,
      brandName: p.brandName,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      price: p.discountPrice ?? p.regularPrice,
    })),
  });
}
