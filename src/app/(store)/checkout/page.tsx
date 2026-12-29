import type { Metadata } from 'next';
import { CheckoutPage } from '@/src/views/CheckoutPage';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CheckoutPage />;
}
