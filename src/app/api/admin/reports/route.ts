import { prisma } from '@/src/server/db';
import { requireRoleUser } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapOrder, mapProduct } from '@/src/server/prismaMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRoleUser(req, 'ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [ordersDb, productsDb] = await Promise.all([
      prisma.order.findMany({
        include: { items: true, delivery: true, trackingHistory: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        include: { brand: true, category: true, spec: true },
      }),
    ]);

    const orders = ordersDb.map(mapOrder);
    const products = productsDb.map(mapProduct);
    const productById = new Map(products.map((p) => [p.id, p]));
    const activeOrders = orders.filter((o) => o.status !== 'CANCELLED');

    const byCategory = new Map<string, { category: string; units: number; revenue: number }>();
    const byBrand = new Map<string, { brand: string; units: number; revenue: number }>();

    for (const order of activeOrders) {
      for (const item of order.items) {
        const prod = productById.get(item.productId);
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

    const totalStockValue = products.reduce(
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
        deliveryCompletionRate: orders.length
          ? Math.round(
              (orders.filter((o) => o.status === 'DELIVERED').length / orders.length) * 100
            )
          : 0,
      },
      byCategory: Array.from(byCategory.values()),
      byBrand: Array.from(byBrand.values()),
      orders,
      inventory: products.map((p) => ({
        sku: p.sku,
        name: p.name,
        brandName: p.brandName,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        price: p.discountPrice ?? p.regularPrice,
      })),
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to generate reports.');
  }
}
