import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import {
  getPublicBootstrapData,
  getPublicProductsPage,
} from '@/src/server/storefrontQueries';
import { ShopPage } from '@/src/views/ShopPage';

export const dynamic = 'force-dynamic';

type ShopSearchParams = Promise<Record<string, string | string[] | undefined>>;

function getFirst(val: string | string[] | undefined): string | undefined {
  return typeof val === 'string' ? val : Array.isArray(val) ? val[0] : undefined;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const brandId = getFirst(params.brandId);
  const categoryId = getFirst(params.categoryId);
  const offersOnly = getFirst(params.offersOnly) === 'true';
  const bootstrap = await getPublicBootstrapData();

  const brand = brandId ? bootstrap.brands.find((b) => b.id === brandId) : undefined;
  const category = categoryId ? bootstrap.categories.find((c) => c.id === categoryId) : undefined;

  let title = 'Shop All Tyres';
  let description =
    'Browse genuine car, SUV, van, motorcycle, and commercial tyres in stock with transparent LKR pricing and islandwide delivery.';
  let canonical = '/shop';

  if (brand && category) {
    title = `${brand.name} ${category.name} Tyres`;
    description = `Shop genuine ${brand.name} ${category.name} tyres at Sisira Tyre House. Verified DOT stock and islandwide Sri Lanka delivery.`;
  } else if (brand) {
    title = `${brand.name} Tyres – Official Catalogue`;
    description = `Explore genuine ${brand.name} (${brand.country}) tyres at Sisira Tyre House. ${brand.description}`;
    canonical = `/shop?brandId=${encodeURIComponent(brand.id)}`;
  } else if (category) {
    title = `${category.name} – Tyre Catalogue`;
    description = `${category.description} Shop ${category.name} online at Sisira Tyre House.`;
    canonical = `/shop?categoryId=${encodeURIComponent(category.id)}`;
  } else if (offersOnly) {
    title = 'Special Tyre Offers & Discounts';
    description = 'Save on genuine car, SUV, and commercial tyres with current Sisira Tyre House promotions.';
  }

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} | Sisira Tyre House`,
      description,
      url: `${getSiteUrl()}${canonical}`,
      type: 'website',
    },
  };
}

export default async function Page({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  const params = await searchParams;
  const parseNum = (v: string | undefined) => {
    if (!v || !v.trim()) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const sortParam = getFirst(params.sortBy);
  const [initialBootstrap, initialData] = await Promise.all([
    getPublicBootstrapData(),
    getPublicProductsPage({
      search: getFirst(params.search),
      brandId: getFirst(params.brandId),
      categoryId: getFirst(params.categoryId),
      width: parseNum(getFirst(params.width)),
      aspectRatio: parseNum(getFirst(params.aspectRatio)),
      rimDiameter: parseNum(getFirst(params.rimDiameter)),
      minPrice: parseNum(getFirst(params.minPrice)),
      maxPrice: parseNum(getFirst(params.maxPrice)),
      inStockOnly: getFirst(params.inStockOnly) === 'true',
      offersOnly: getFirst(params.offersOnly) === 'true',
      sortBy: sortParam
        ? (sortParam as 'price_asc' | 'price_desc' | 'newest' | 'popular' | 'bestsellers')
        : 'popular',
      page: parseNum(getFirst(params.page)) ?? 1,
      pageSize: 9,
    }),
  ]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ShopPage initialData={initialData} initialBootstrap={initialBootstrap} />
    </Suspense>
  );
}
