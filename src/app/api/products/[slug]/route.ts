import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const store = loadStore();
  const product = store.products.find((p) => p.slug === slug || p.id === slug);
  if (!product) {
    return Response.json({ error: 'Product not found.' }, { status: 404 });
  }
  const related = store.products
    .filter(
      (p) =>
        p.id !== product.id &&
        p.available &&
        (p.categoryId === product.categoryId || p.spec.rimDiameter === product.spec.rimDiameter)
    )
    .slice(0, 4);

  return Response.json({ product, related });
}
