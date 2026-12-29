import type { MetadataRoute } from 'next';
import { prisma } from '@/src/server/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const products = await prisma.product.findMany({
    where: { available: true },
    select: { slug: true },
  });

  const staticRoutes = ['', '/shop', '/tyre-finder', '/track-order', '/about', '/contact'];
  const productUrls = products.map((p) => `/shop/${encodeURIComponent(p.slug)}`);

  return [...staticRoutes, ...productUrls].map((p) => ({
    url: `${baseUrl}${p}`,
  }));
}
