import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginPage } from '@/src/views/LoginPage';

export const metadata: Metadata = {
  title: 'Sign In',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginPage />
    </Suspense>
  );
}
