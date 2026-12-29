import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { getPublicBootstrapData } from '@/src/server/storefrontQueries';
import { HomePage } from '@/src/views/HomePage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sisira Tyre House – Genuine Car, SUV & Commercial Tyres in Sri Lanka',
  description:
    'Shop genuine car, SUV, van, motorcycle, and commercial tyres online at Sisira Tyre House. Use Tyre Finder, pay via COD or Bank Transfer, and track islandwide delivery.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Sisira Tyre House – Genuine Car, SUV & Commercial Tyres in Sri Lanka',
    description:
      'Shop genuine car, SUV, van, motorcycle, and commercial tyres online with islandwide delivery across Sri Lanka.',
    url: getSiteUrl(),
    type: 'website',
  },
};

export default async function Page() {
  const initialBootstrap = await getPublicBootstrapData();
  const siteUrl = getSiteUrl();
  const content = initialBootstrap.content;

  const localBusinessJsonLd = content
    ? {
        '@context': 'https://schema.org',
        '@type': 'AutoPartsStore',
        name: 'Sisira Tyre House',
        url: siteUrl,
        telephone: content.businessPhone,
        email: content.businessEmail,
        address: {
          '@type': 'PostalAddress',
          streetAddress: content.businessAddress,
          addressCountry: 'LK',
        },
        openingHours: content.openingHours,
        priceRange: 'LKR',
        paymentAccepted: 'Cash on Delivery, Bank Transfer',
      }
    : null;

  return (
    <>
      {localBusinessJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
      )}
      <HomePage initialBootstrap={initialBootstrap} />
    </>
  );
}
