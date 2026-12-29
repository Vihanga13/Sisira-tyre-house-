import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { formatLkr, formatTyreSize, getEffectivePrice } from '@/src/lib/domain';
import { getSiteUrl } from '@/src/lib/seo';
import { getPublicProductBySlug } from '@/src/server/storefrontQueries';
import { ProductDetailPage } from '@/src/views/ProductDetailPage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicProductBySlug(slug);
  if (!data) {
    return {
      title: 'Tyre Not Found',
      robots: { index: false, follow: false },
    };
  }

  const { product } = data;
  const sizeLabel = formatTyreSize(product.spec);
  const price = getEffectivePrice(product);
  const inStock = product.available && product.stock > 0;
  const availabilityLabel = inStock ? 'In Stock' : 'Out of Stock';
  const siteUrl = getSiteUrl();
  const canonicalPath = `/shop/${encodeURIComponent(product.slug)}`;
  const title = `${product.brandName} ${product.name} ${sizeLabel}`;
  const description = `${product.brandName} ${product.name} (${sizeLabel}, ${product.spec.tyreType}) — ${formatLkr(price)} (${availabilityLabel}). ${product.spec.vehicleCompatibility}. ${product.spec.warrantyMonths}-month warranty.`;
  const imageUrl = product.images[0]
    ? product.images[0].startsWith('http')
      ? product.images[0]
      : `${siteUrl}${product.images[0]}`
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: `${title} | Sisira Tyre House`,
      description,
      url: `${siteUrl}${canonicalPath}`,
      type: 'website',
      ...(imageUrl ? { images: [{ url: imageUrl, alt: title }] } : {}),
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicProductBySlug(slug);
  if (!data) {
    notFound();
  }

  const { product, related } = data;
  const siteUrl = getSiteUrl();
  const sizeLabel = formatTyreSize(product.spec);
  const effectivePrice = getEffectivePrice(product);
  const inStock = product.available && product.stock > 0;
  const canonicalUrl = `${siteUrl}/shop/${encodeURIComponent(product.slug)}`;
  const imageUrls = product.images.map((img) =>
    img.startsWith('http') ? img : `${siteUrl}${img}`
  );

  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.brandName} ${product.name} ${sizeLabel}`,
    sku: product.sku,
    description: product.description,
    image: imageUrls,
    brand: {
      '@type': 'Brand',
      name: product.brandName,
    },
    category: product.categoryName,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'LKR',
      price: effectivePrice,
      availability: inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  if (product.reviewCount > 0) {
    productJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.reviewCount,
    };
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Shop',
        item: `${siteUrl}/shop`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.categoryName,
        item: `${siteUrl}/shop?categoryId=${encodeURIComponent(product.categoryId)}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: `${product.brandName} ${product.name}`,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailPage initialProduct={product} initialRelated={related} />
    </>
  );
}
