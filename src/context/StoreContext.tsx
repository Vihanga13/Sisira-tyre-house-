'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { Brand, CartItem, Category, Product, WebsiteContent } from '../types/index';

interface BootstrapPayload {
  categories: Category[];
  brands: Brand[];
  featuredProducts: Product[];
  bestSellers: Product[];
  specialOffers: Product[];
  content: WebsiteContent;
  tyreSpecsIndex: {
    widths: number[];
    aspectRatios: number[];
    rimDiameters: number[];
  };
  payHereConfigured: boolean;
}

interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  bootstrap: BootstrapPayload | null;
  loadingBootstrap: boolean;
  bootstrapError: string | null;
  refreshBootstrap: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  addToCart: (productId: string, quantity?: number, label?: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const CART_STORAGE_KEY = 'sisira_tyre_cart_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && typeof i.productId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0)
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    setCart(loadSavedCart());
    setCartHydrated(true);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    setLoadingBootstrap(true);
    setBootstrapError(null);
    try {
      const data = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setBootstrap(data);
    } catch (err) {
      setBootstrapError(err instanceof Error ? err.message : 'Unable to load store catalogue.');
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartHydrated]);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const addToCart = useCallback(
    (productId: string, quantity = 1, label?: string) => {
      const safeQty = Math.max(1, Math.min(20, Math.floor(quantity)));
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (existing) {
          return prev.map((i) =>
            i.productId === productId ? { ...i, quantity: Math.min(40, i.quantity + safeQty) } : i
          );
        }
        return [...prev, { productId, quantity: safeQty }];
      });
      notify(label ? `Added ${label} to cart` : 'Added tyre to cart', 'success');
    },
    [notify]
  );

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(40, quantity) } : i))
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      notify('Removed item from cart', 'info');
    },
    [notify]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        bootstrap,
        loadingBootstrap,
        bootstrapError,
        refreshBootstrap,
        cart,
        cartCount,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        notify,
      }}
    >
      {children}
      {/* Clean toast notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              toast.tone === 'error'
                ? 'bg-[#292929] text-white border-[#E83339]'
                : toast.tone === 'info'
                  ? 'bg-[#292929] text-white border-[#9E9A9A]/40'
                  : 'bg-[#292929] text-white border-[#E83339]'
            }`}
          >
            <span className="inline-block w-1.5 h-1.5 bg-[#E83339] mr-2.5 align-middle" />
            {toast.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
