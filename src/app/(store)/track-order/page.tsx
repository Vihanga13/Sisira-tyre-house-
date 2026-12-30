import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getSiteUrl } from '@/src/lib/seo';
import { TrackOrderPage } from '@/src/views/TrackOrderPage';

export const metadata: Metadata = {
  title: 'Track Your Order – Live Delivery Status',
  description:
    'Track your Sisira Tyre House tyre delivery in real time using your Order ID and registered phone number.',
  alternates: { canonical: '/track-order' },
  openGraph: {
    title: 'Track Your Order | Sisira Tyre House',
    description: 'Inspect live dispatch milestones and delivery progress for your tyre order.',
    url: `${getSiteUrl()}/track-order`,
    type: 'website',
  },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <TrackOrderPage />
    </Suspense>
  );
}
