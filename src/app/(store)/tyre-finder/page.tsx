import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { TyreFinderPage } from '@/src/views/TyreFinderPage';

export const metadata: Metadata = {
  title: 'Tyre Size Finder – Match Width, Aspect Ratio & Rim Diameter',
  description:
    'Find exact compatible tyres for your vehicle by entering sidewall width, aspect ratio, and rim diameter at Sisira Tyre House.',
  alternates: { canonical: '/tyre-finder' },
  openGraph: {
    title: 'Tyre Size Finder | Sisira Tyre House',
    description:
      'Match exact tyre dimensions (Width / Aspect Ratio / Rim Diameter) against live stock.',
    url: `${getSiteUrl()}/tyre-finder`,
    type: 'website',
  },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <TyreFinderPage />
    </Suspense>
  );
}
