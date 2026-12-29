'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Building2, CheckCircle2, CreditCard, Lock, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatLkr, SRI_LANKA_DISTRICTS } from '../lib/domain';
import type { Order, PaymentMethod } from '../types/index';

interface CartQuote {
  items: Array<{
    productId: string;
    name: string;
    sizeLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    available: boolean;
  }>;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  appliedPromo?: string;
}

export function CheckoutPage() {
  const { cart, clearCart, bootstrap, notify, refreshBootstrap } = useStore();
  const { user, token } = useAuth();
  const searchParams = useSearchParams();

  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(defaultAddr?.line1 || '');
  const [district, setDistrict] = useState(
    searchParams?.get('district') || defaultAddr?.district || 'Colombo'
  );
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');
  const [instructions, setInstructions] = useState('');
  const [promoCode, setPromoCode] = useState(searchParams?.get('promo') || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const idempotencyKey = useMemo(
    () => `sth-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    []
  );

  useEffect(() => {
    if (cart.length === 0) return;
    apiRequest<CartQuote>('/api/cart/quote', {
      method: 'POST',
      body: JSON.stringify({ items: cart, district, promoCode: promoCode || undefined }),
    })
      .then((res) => setQuote(res))
      .catch(() => {});
  }, [cart, district, promoCode]);

  const content = bootstrap?.content;
  const payHereConfigured = bootstrap?.payHereConfigured ?? false;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        token,
        body: JSON.stringify({
          idempotencyKey,
          items: cart,
          customer: {
            fullName,
            email,
            phone,
            address,
            district,
            city,
            postalCode,
            instructions: instructions || undefined,
          },
          paymentMethod,
          promoCode: promoCode || undefined,
        }),
      });
      setConfirmedOrder(res.order);
      clearCart();
      void refreshBootstrap();
      notify(`Order ${res.order.orderNumber} placed successfully`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="border border-[#E5E4E4] bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#15803D]">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest">Order Confirmed</p>
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-[#292929]">
                Thank You, {confirmedOrder.customer.fullName}
              </h1>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F7F7F7] border border-[#E5E4E4] p-5 text-sm">
            <div>
              <p className="text-xs text-[#6B6B6B]">Order Number</p>
              <p
                data-testid="confirmed-order-number"
                className="mt-1 font-mono font-bold text-[#292929]"
              >
                {confirmedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B6B6B]">Payment Method & Status</p>
              <p className="mt-1 font-semibold text-[#292929]">
                {confirmedOrder.paymentMethod.replace(/_/g, ' ')} · {confirmedOrder.paymentStatus}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B6B6B]">Order Total</p>
              <p className="mt-1 font-mono font-bold text-[#E83339] tabular-nums">
                {formatLkr(confirmedOrder.total)}
              </p>
            </div>
          </div>

          {confirmedOrder.paymentMethod === 'PAYHERE' && !payHereConfigured && (
            <div className="mt-5 p-4 border border-[#292929]/25 bg-[#F7F7F7] text-xs text-[#292929] leading-relaxed">
              <strong>PayHere Sandbox Notice:</strong> Live PayHere merchant credentials are not
              configured in this preview environment. Your order has been recorded with payment
              status <strong>PENDING</strong> — no fake payment confirmation was applied.
            </div>
          )}

          {confirmedOrder.paymentMethod === 'BANK_TRANSFER' && (
            <div className="mt-5 p-4 border border-[#292929]/25 bg-[#F7F7F7] text-xs text-[#292929] leading-relaxed">
              <strong>Bank Transfer Instructions:</strong> {content?.bankTransferDetails}
            </div>
          )}

          <div className="mt-6 border-t border-[#E5E4E4] pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B] mb-3">
              Ordered Tyres
            </h2>
            <ul className="divide-y divide-[#E5E4E4] text-sm">
              {confirmedOrder.items.map((item) => (
                <li key={item.productId} className="py-2.5 flex items-center justify-between gap-4">
                  <span>
                    <strong className="text-[#292929]">{item.name}</strong>{' '}
                    <span className="font-mono text-xs text-[#6B6B6B]">({item.sizeLabel})</span> ×{' '}
                    {item.quantity}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatLkr(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(
                confirmedOrder.orderNumber
              )}&phone=${encodeURIComponent(confirmedOrder.customer.phone)}`}
              className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
            >
              Track This Order
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 border border-[#292929] text-[#292929] text-sm font-semibold hover:bg-[#292929] hover:text-white transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#292929]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[#6B6B6B]">Add tyres to your cart before proceeding to checkout.</p>
        <Link href="/shop" className="mt-6 inline-block px-6 py-3 bg-[#E83339] text-white text-sm font-semibold">
          Browse Tyres
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 py-10">
      <div className="pb-6 border-b border-[#E5E4E4] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Secure Order Placement
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold text-[#292929]">
            Checkout
          </h1>
        </div>
        {!user && (
          <p className="text-xs text-[#6B6B6B]">
            Checking out as Guest ·{' '}
            <Link href="/login" className="text-[#E83339] font-semibold hover:underline">
              Sign in for saved addresses
            </Link>
          </p>
        )}
      </div>

      {error && (
        <div className="mt-6 p-4 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-6">
          <section className="border border-[#E5E4E4] bg-white p-6 space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              1. Customer & Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#292929] mb-1">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#292929] mb-1">
                  Phone Number (Used for Order Tracking) *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  placeholder="077 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-email" className="block text-xs font-semibold text-[#292929] mb-1">
                Email Address *
              </label>
              <input
                id="chk-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs font-semibold text-[#292929] mb-1">
                Street Delivery Address *
              </label>
              <input
                id="chk-address"
                type="text"
                required
                placeholder="House / Building No, Road, Lane"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="chk-district" className="block text-xs font-semibold text-[#292929] mb-1">
                  District *
                </label>
                <select
                  id="chk-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                >
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="chk-city" className="block text-xs font-semibold text-[#292929] mb-1">
                  City / Town *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
              <div>
                <label htmlFor="chk-postal" className="block text-xs font-semibold text-[#292929] mb-1">
                  Postal Code *
                </label>
                <input
                  id="chk-postal"
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] font-mono focus:outline-none focus:border-[#E83339]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#292929] mb-1">
                Additional Delivery Instructions (Optional)
              </label>
              <textarea
                id="chk-notes"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Preferred call-before-arrival window, landmark, or garage bay..."
                className="w-full px-3.5 py-2 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>
          </section>

          <section className="border border-[#E5E4E4] bg-white p-6 space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              2. Payment Method
            </h2>

            <div className="space-y-3">
              {content?.enableCod !== false && (
                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[#E83339] bg-[#F7F7F7]'
                      : 'border-[#E5E4E4] hover:border-[#292929]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#E83339]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#E83339]" />
                      <span className="text-sm font-bold text-[#292929]">Cash on Delivery (COD)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6B6B]">
                      Pay in LKR upon inspection when your tyres arrive at your doorstep.
                    </p>
                  </div>
                </label>
              )}

              {content?.enablePayHere !== false && (
                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'PAYHERE'
                      ? 'border-[#E83339] bg-[#F7F7F7]'
                      : 'border-[#E5E4E4] hover:border-[#292929]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="PAYHERE"
                    checked={paymentMethod === 'PAYHERE'}
                    onChange={() => setPaymentMethod('PAYHERE')}
                    className="mt-1 accent-[#E83339]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#E83339]" />
                      <span className="text-sm font-bold text-[#292929]">
                        PayHere Online Payment (Sri Lanka)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6B6B]">
                      Visa, MasterCard, LankaQR, and Frimi via verified PayHere server callback.
                      {!payHereConfigured && ' (Sandbox mode — order stays Pending until verified.)'}
                    </p>
                  </div>
                </label>
              )}

              {content?.enableBankTransfer !== false && (
                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'border-[#E83339] bg-[#F7F7F7]'
                      : 'border-[#E5E4E4] hover:border-[#292929]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="BANK_TRANSFER"
                    checked={paymentMethod === 'BANK_TRANSFER'}
                    onChange={() => setPaymentMethod('BANK_TRANSFER')}
                    className="mt-1 accent-[#E83339]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#E83339]" />
                      <span className="text-sm font-bold text-[#292929]">Direct Bank Transfer</span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6B6B]">{content?.bankTransferDetails}</p>
                  </div>
                </label>
              )}
            </div>
          </section>
        </div>

        {/* Right: Server-Verified Order Review */}
        <aside className="lg:col-span-5 border border-[#E5E4E4] bg-[#F7F7F7] p-6 space-y-5 sticky top-24">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
            Order Review
          </h2>

          <ul className="divide-y divide-[#E5E4E4] text-sm">
            {quote?.items.map((item) => (
              <li key={item.productId} className="py-3 flex justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#292929]">{item.name}</p>
                  <p className="text-xs font-mono text-[#6B6B6B]">
                    {item.sizeLabel} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono font-semibold text-[#292929] tabular-nums shrink-0">
                  {formatLkr(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor="chk-promo" className="block text-xs font-semibold text-[#292929] mb-1">
              Promo Code (Optional)
            </label>
            <input
              id="chk-promo"
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="SISIRA5"
              className="w-full px-3 py-2 text-xs bg-white border border-[#E5E4E4] font-mono uppercase"
            />
          </div>

          {quote && (
            <dl className="space-y-2 pt-4 border-t border-[#E5E4E4] text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6B6B6B]">Subtotal</dt>
                <dd className="font-mono font-semibold tabular-nums">{formatLkr(quote.subtotal)}</dd>
              </div>
              {quote.discount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <dt>Discount ({quote.appliedPromo})</dt>
                  <dd className="font-mono font-semibold tabular-nums">-{formatLkr(quote.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#6B6B6B]">Delivery ({district})</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {quote.deliveryFee === 0 ? 'FREE' : formatLkr(quote.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5E4E4] text-lg font-bold">
                <dt>Server-Verified Total</dt>
                <dd className="font-mono text-[#E83339] tabular-nums">{formatLkr(quote.total)}</dd>
              </div>
            </dl>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-6 py-4 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Validating Stock & Creating Order...' : 'Confirm & Place Order'}
          </button>

          <p className="text-xs text-[#6B6B6B] text-center">
            All prices, stock levels, and delivery totals are verified on the server before order
            creation.
          </p>
        </aside>
      </form>
    </div>
  );
}
