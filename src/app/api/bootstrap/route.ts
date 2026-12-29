import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = loadStore();
  const visibleCategories = store.categories
    .filter((c) => c.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const visibleBrands = store.brands.filter((b) => b.visible);
  const activeProducts = store.products.filter((p) => p.available);

  const widths = Array.from(new Set(store.products.map((p) => p.spec.width))).sort((a, b) => a - b);
  const aspectRatios = Array.from(new Set(store.products.map((p) => p.spec.aspectRatio))).sort(
    (a, b) => a - b
  );
  const rimDiameters = Array.from(new Set(store.products.map((p) => p.spec.rimDiameter))).sort(
    (a, b) => a - b
  );

  return Response.json({
    categories: visibleCategories,
    brands: visibleBrands,
    featuredProducts: activeProducts.filter((p) => p.featured).slice(0, 6),
    bestSellers: activeProducts.filter((p) => p.bestSeller).slice(0, 6),
    specialOffers: activeProducts
      .filter((p) => p.discountPrice && p.discountPrice < p.regularPrice)
      .slice(0, 6),
    content: store.websiteContent,
    tyreSpecsIndex: { widths, aspectRatios, rimDiameters },
    payHereConfigured: Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET),
  });
}
