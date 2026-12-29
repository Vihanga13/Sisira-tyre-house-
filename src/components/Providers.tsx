'use client';

import React, { Suspense } from 'react';
import { AuthProvider } from '../context/AuthContext';
import { StoreProvider } from '../context/StoreContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <StoreProvider>
        <Suspense fallback={<div className="min-h-screen bg-white" />}>{children}</Suspense>
      </StoreProvider>
    </AuthProvider>
  );
}
