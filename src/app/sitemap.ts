import type { MetadataRoute } from 'next';
import { loadStore } from '@/src/server/store';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const store = loadStore();
  const staticRoutes = ['', '/shop', '/tyre-finder', '/track-order', '/about', '/contact'];
  const productUrls = store.products
    .filter((p) => p.available)
    .map((p) => `/shop/${encodeURIComponent(p.slug)}`);

  return [...staticRoutes, ...productUrls].map((p) => ({
    url: `${baseUrl}${p}`,
  }));
}
