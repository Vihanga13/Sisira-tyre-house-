import { calculateOrderTotals, formatTyreSize, getEffectivePrice } from '@/src/lib/domain';
import { prisma } from '@/src/server/db';
import { readJsonBody } from '@/src/server/nextAuth';
import { handlePrismaError } from '@/src/server/prismaHelpers';
import { mapProduct } from '@/src/server/prismaMappers';
import type { Product } from '@/src/types';

export async function POST(req: Request) {
  try {
    const body = await readJsonBody<{
      items?: Array<{ productId?: string; quantity?: number }>;
      district?: string;
      promoCode?: string;
    }>(req);

    const itemsRaw = Array.isArray(body?.items) ? body.items : [];
    const district = typeof body?.district === 'string' ? body.district : 'Colombo';
    const promoCode = typeof body?.promoCode === 'string' ? body.promoCode : undefined;

    const productIds = Array.from(
      new Set(
        itemsRaw
          .map((i) => (i && typeof i.productId === 'string' ? i.productId : null))
          .filter((id): id is string => Boolean(id))
      )
    );

    const [dbProducts, settings] = await Promise.all([
      productIds.length > 0
        ? prisma.product.findMany({
            where: { id: { in: productIds } },
            include: { brand: true, category: true, spec: true },
          })
        : Promise.resolve([]),
      prisma.storeSettings.findUnique({ where: { id: 'default' } }),
    ]);

    const freeDeliveryThreshold = settings?.freeDeliveryThreshold ?? 75000;
    const productMap = new Map<string, Product>();
    for (const p of dbProducts) {
      productMap.set(p.id, mapProduct(p));
    }

    const resolvedItems: Array<{
      productId: string;
      name: string;
      slug: string;
      brandName: string;
      sizeLabel: string;
      imageUrl: string;
      unitPrice: number;
      regularPrice: number;
      stock: number;
      available: boolean;
      quantity: number;
      lineTotal: number;
    }> = [];

    for (const raw of itemsRaw) {
      if (!raw || typeof raw.productId !== 'string') continue;
      const qty = Math.max(1, Math.min(40, Math.floor(Number(raw.quantity) || 1)));
      const product = productMap.get(raw.productId);
      if (!product) continue;
      const unitPrice = getEffectivePrice(product);
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        brandName: product.brandName,
        sizeLabel: formatTyreSize(product.spec),
        imageUrl: product.images[0] || '',
        unitPrice,
        regularPrice: product.regularPrice,
        stock: product.stock,
        available: product.available && product.stock >= qty,
        quantity: qty,
        lineTotal: unitPrice * qty,
      });
    }

    if (resolvedItems.length === 0) {
      return Response.json({
        items: [],
        subtotal: 0,
        discount: 0,
        deliveryFee: 0,
        total: 0,
        freeDeliveryThreshold,
      });
    }

    const totals = calculateOrderTotals(
      resolvedItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
      district,
      promoCode,
      freeDeliveryThreshold
    );

    return Response.json({
      items: resolvedItems,
      ...totals,
      freeDeliveryThreshold,
    });
  } catch (err) {
    return handlePrismaError(err, 'Failed to calculate cart quote.');
  }
}
