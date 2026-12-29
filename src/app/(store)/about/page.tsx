import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { getPublicBootstrapData } from '@/src/server/storefrontQueries';
import { AboutPage } from '@/src/views/AboutPage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Us – Sri Lanka Tyre Specialists',
  description:
    'Learn about Sisira Tyre House, our genuine tyre sourcing, transparent LKR pricing, and islandwide delivery network.',
  alternates: { canonical: '/about' },
  openGraph: {
    title: 'About Sisira Tyre House',
    description:
      'Genuine car, SUV, van, motorcycle, and commercial tyres with transparent pricing and doorstep delivery across Sri Lanka.',
    url: `${getSiteUrl()}/about`,
    type: 'website',
  },
};

export default async function Page() {
  const bootstrap = await getPublicBootstrapData();
  return <AboutPage initialContent={bootstrap.content} />;
}
