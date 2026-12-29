'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatLkr, SRI_LANKA_DISTRICTS } from '../lib/domain';
import { SafeImage } from '../components/ui/SafeImage';

interface QuotedCartItem {
  productId: string;
  name: string;
  slug: string;
  brandName: string;
  sizeLabel: string;
  imageUrl: string;
  unitPrice: number;
  regularPrice: number;
  stock: number;
  available: boolean;
  quantity: number;
  lineTotal: number;
}

interface CartQuoteResponse {
  items: QuotedCartItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  appliedPromo?: string;
  freeDeliveryThreshold: number;
}

export function CartPage() {
  const { cart, updateCartQuantity, removeFromCart } = useStore();
  const [district, setDistrict] = useState('Colombo');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [quote, setQuote] = useState<CartQuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    apiRequest<CartQuoteResponse>('/api/cart/quote', {
      method: 'POST',
      body: JSON.stringify({ items: cart, district, promoCode: appliedPromoCode || undefined }),
    })
      .then((res) => setQuote(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to calculate cart totals.'))
      .finally(() => setLoading(false));
  }, [cart, district, appliedPromoCode]);

  const hasStockIssue = Boolean(quote?.items.some((i) => !i.available));
  const freeRemaining = quote
    ? Math.max(0, quote.freeDeliveryThreshold - (quote.subtotal - quote.discount))
    : 0;

  return (
    <div className="w-full px-4 sm:px-6 py-10">
      <div className="pb-6 border-b border-[#E5E4E4]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
          Your Selection
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold text-[#292929]">
          Shopping Cart
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 border border-[#E5E4E4] bg-[#F7F7F7] p-14 text-center max-w-xl mx-auto">
          <ShoppingCart className="w-10 h-10 text-[#9E9A9A] mx-auto" />
          <h2 className="mt-4 text-xl font-bold text-[#292929]">Your shopping cart is empty</h2>
          <p className="mt-2 text-sm text-[#6B6B6B]">
            Browse our tyre catalogue or use the Tyre Finder to match your exact vehicle size.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
            >
              Shop Tyres
            </Link>
            <Link
              href="/tyre-finder"
              className="px-6 py-3 border border-[#292929] text-[#292929] text-sm font-semibold hover:bg-[#292929] hover:text-white transition-colors"
            >
              Open Tyre Finder
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {error && (
              <div className="p-4 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
                {error}
              </div>
            )}

            {loading && !quote ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, idx) => (
                  <div key={idx} className="h-32 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
                ))}
              </div>
            ) : (
              quote?.items.map((item) => (
                <div
                  key={item.productId}
                  className="border border-[#E5E4E4] bg-white p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                >
                  <Link
                    href={`/shop/${item.slug}`}
                    className="w-28 aspect-[4/3] bg-[#F4F4F4] shrink-0 overflow-hidden border border-[#E5E4E4]"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackLabel={item.sizeLabel}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#6B6B6B]">
                      <span className="font-semibold text-[#292929]">{item.brandName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-[#292929]">{item.sizeLabel}</span>
                    </div>
                    <Link
                      href={`/shop/${item.slug}`}
                      className="mt-1 block text-base font-bold text-[#292929] hover:text-[#E83339] truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 font-mono text-xs text-[#6B6B6B] tabular-nums">
                      {formatLkr(item.unitPrice)} each
                    </p>
                    <p
                      className={`mt-1 text-xs font-medium ${
                        item.available ? 'text-[#15803D]' : 'text-[#E83339]'
                      }`}
                    >
                      {item.available
                        ? `In stock (${item.stock} available)`
                        : `Only ${item.stock} available — reduce quantity before checkout`}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 self-stretch sm:self-center justify-between sm:justify-end">
                    <div className="inline-flex items-center border border-[#E5E4E4]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        className="p-2 hover:bg-[#F4F4F4]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={item.quantity >= item.stock}
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                        className="p-2 hover:bg-[#F4F4F4] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[110px]">
                      <p className="font-mono text-sm font-bold text-[#292929] tabular-nums">
                        {formatLkr(item.lineTotal)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="mt-1 text-xs text-[#6B6B6B] hover:text-[#E83339] inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-4 border border-[#E5E4E4] bg-[#F7F7F7] p-6 space-y-5">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              Order Summary
            </h2>

            {quote && (
              <div className="p-3 bg-white border border-[#E5E4E4] text-xs text-[#292929]">
                {freeRemaining === 0 ? (
                  <span className="font-semibold text-[#15803D]">
                    Your order qualifies for FREE islandwide delivery.
                  </span>
                ) : (
                  <span>
                    Add{' '}
                    <strong className="font-mono tabular-nums">{formatLkr(freeRemaining)}</strong>{' '}
                    more to unlock free islandwide delivery.
                  </span>
                )}
              </div>
            )}

            <div>
              <label htmlFor="cart-district" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Estimate Delivery District
              </label>
              <select
                id="cart-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cart-promo" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-promo"
                  type="text"
                  placeholder="Try SISIRA5"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#E5E4E4] font-mono uppercase focus:outline-none focus:border-[#E83339]"
                />
                <button
                  type="button"
                  onClick={() => setAppliedPromoCode(promoInput.trim())}
                  className="px-4 py-2 bg-[#292929] hover:bg-[#1C1C1C] text-white text-xs font-semibold whitespace-nowrap"
                >
                  Apply
                </button>
              </div>
              {appliedPromoCode && quote && !quote.appliedPromo && (
                <p className="mt-1 text-xs text-[#E83339]">Promo code not recognized.</p>
              )}
              {quote?.appliedPromo && (
                <p className="mt-1 text-xs text-[#15803D]">
                  Promo code <span className="font-mono font-semibold">{quote.appliedPromo}</span> applied.
                </p>
              )}
            </div>

            {quote && (
              <dl className="space-y-2.5 pt-4 border-t border-[#E5E4E4] text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#6B6B6B]">Subtotal</dt>
                  <dd className="font-mono font-semibold text-[#292929] tabular-nums">
                    {formatLkr(quote.subtotal)}
                  </dd>
                </div>
                {quote.discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <dt>Discount ({quote.appliedPromo})</dt>
                    <dd className="font-mono font-semibold tabular-nums">
                      -{formatLkr(quote.discount)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#6B6B6B]">Delivery ({district})</dt>
                  <dd className="font-mono font-semibold text-[#292929] tabular-nums">
                    {quote.deliveryFee === 0 ? 'FREE' : formatLkr(quote.deliveryFee)}
                  </dd>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E5E4E4] text-base font-bold">
                  <dt>Total</dt>
                  <dd className="font-mono text-[#E83339] tabular-nums">
                    {formatLkr(quote.total)}
                  </dd>
                </div>
              </dl>
            )}

            <Link
              href={
                hasStockIssue
                  ? '#'
                  : `/checkout?district=${encodeURIComponent(district)}${
                      quote?.appliedPromo ? `&promo=${encodeURIComponent(quote.appliedPromo)}` : ''
                    }`
              }
              aria-disabled={hasStockIssue}
              onClick={(e) => {
                if (hasStockIssue) e.preventDefault();
              }}
              className={`w-full px-6 py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                hasStockIssue
                  ? 'bg-[#9E9A9A] text-white cursor-not-allowed'
                  : 'bg-[#E83339] hover:bg-[#C82329] text-white'
              }`}
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
