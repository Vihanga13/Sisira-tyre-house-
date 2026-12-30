import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CheckoutPage } from '@/src/views/CheckoutPage';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <CheckoutPage />
    </Suspense>
  );
}
