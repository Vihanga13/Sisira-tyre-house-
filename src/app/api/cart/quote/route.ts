import { calculateOrderTotals, formatTyreSize, getEffectivePrice } from '@/src/lib/domain';
import { readJsonBody } from '@/src/server/nextAuth';
import { loadStore } from '@/src/server/store';

export async function POST(req: Request) {
  const body = await readJsonBody<{
    items?: Array<{ productId?: string; quantity?: number }>;
    district?: string;
    promoCode?: string;
  }>(req);

  const itemsRaw = Array.isArray(body?.items) ? body.items : [];
  const district = typeof body?.district === 'string' ? body.district : 'Colombo';
  const promoCode = typeof body?.promoCode === 'string' ? body.promoCode : undefined;

  const store = loadStore();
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
    const product = store.products.find((p) => p.id === raw.productId);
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
      freeDeliveryThreshold: store.websiteContent.freeDeliveryThreshold,
    });
  }

  const totals = calculateOrderTotals(
    resolvedItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
    district,
    promoCode,
    store.websiteContent.freeDeliveryThreshold
  );

  return Response.json({
    items: resolvedItems,
    ...totals,
    freeDeliveryThreshold: store.websiteContent.freeDeliveryThreshold,
  });
}
