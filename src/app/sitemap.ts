import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { prisma } from '@/src/server/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      where: { available: true },
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({
      where: { visible: true },
      select: { id: true },
      orderBy: { displayOrder: 'asc' },
    }),
    prisma.brand.findMany({
      where: { visible: true },
      select: { id: true },
    }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/shop',
    '/tyre-finder',
    '/track-order',
    '/about',
    '/contact',
  ].map((p) => ({
    url: `${baseUrl}${p}`,
    changeFrequency: 'weekly',
    priority: p === '' ? 1.0 : 0.8,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${baseUrl}/shop?categoryId=${encodeURIComponent(c.id)}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const brandRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
    url: `${baseUrl}/shop?brandId=${encodeURIComponent(b.id)}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/shop/${encodeURIComponent(p.slug)}`,
    lastModified: p.updatedAt,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...brandRoutes, ...productRoutes];
}
