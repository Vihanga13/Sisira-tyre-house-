import type { Metadata } from 'next';
import { Providers } from '../components/Providers';
import { getSiteUrl } from '../lib/seo';
import '../index.css';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Sisira Tyre House – Online Tyre Store & Delivery Tracking',
    template: '%s | Sisira Tyre House',
  },
  description:
    'Shop genuine car, SUV, van, motorcycle, and commercial tyres online at Sisira Tyre House. Use Tyre Finder, pay securely, and track delivery across Sri Lanka.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Sisira Tyre House – Online Tyre Store & Delivery Tracking',
    description:
      'Shop genuine car, SUV, van, motorcycle, and commercial tyres online at Sisira Tyre House. Use Tyre Finder, pay securely, and track delivery across Sri Lanka.',
    siteName: 'Sisira Tyre House',
    type: 'website',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sisira Tyre House – Online Tyre Store & Delivery Tracking',
    description:
      'Find the perfect tyres for every journey at Sisira Tyre House. Online tyre shopping, Tyre Finder, and live delivery tracking.',
  },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23292929'/%3E%3Ccircle cx='32' cy='32' r='22' fill='none' stroke='%239E9A9A' stroke-width='4'/%3E%3Ccircle cx='32' cy='32' r='13' fill='none' stroke='%23E83339' stroke-width='4.5'/%3E%3Ccircle cx='32' cy='32' r='5' fill='%23FFFFFF'/%3E%3C/svg%3E",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const autoPartsJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AutoPartsStore',
    name: 'Sisira Tyre House',
    url: siteUrl,
    description:
      'Online tyre shopping, tyre size finder, doorstep delivery, and order tracking platform in Sri Lanka.',
    priceRange: 'LKR',
    paymentAccepted: 'Cash on Delivery, Bank Transfer',
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Sisira Tyre House',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/shop?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-[#292929] antialiased selection:bg-[#E83339] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(autoPartsJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
