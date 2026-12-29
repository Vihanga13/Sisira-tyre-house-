import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { getPublicBootstrapData } from '@/src/server/storefrontQueries';
import { ContactPage } from '@/src/views/ContactPage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact & Showroom – Get Tyre Advice & Support',
  description:
    'Contact Sisira Tyre House for tyre sizing help, fleet quotes, showroom location, opening hours, and order support.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Sisira Tyre House',
    description:
      'Reach our tyre specialists by phone, WhatsApp, or showroom visit in Nugegoda, Colombo.',
    url: `${getSiteUrl()}/contact`,
    type: 'website',
  },
};

export default async function Page() {
  const bootstrap = await getPublicBootstrapData();
  return <ContactPage initialContent={bootstrap.content} />;
}
