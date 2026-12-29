'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatLkr, ORDER_STATUS_LABELS, ORDER_TIMELINE_STEPS } from '../lib/domain';
import type { DeliveryLocation, OrderItem, OrderStatus, PaymentMethod, PaymentStatus, TrackingEvent } from '../types/index';

interface TrackedOrderView {
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  delivery: {
    driverName?: string;
    estimatedDeliveryDate?: string;
    deliveryNotes?: string;
    gpsEnabled: boolean;
    lastLocation?: DeliveryLocation;
  };
  trackingHistory: TrackingEvent[];
}

export function TrackOrderPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/track-order';
  const [orderNumber, setOrderNumber] = useState(searchParams?.get('orderNumber') || '');
  const [phone, setPhone] = useState(searchParams?.get('phone') || '');
  const [tracked, setTracked] = useState<TrackedOrderView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupOrder = useCallback(
    async (ordNum: string, phoneNum: string, silent = false) => {
      if (!ordNum.trim() || !phoneNum.trim()) return;
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await apiRequest<{ order: TrackedOrderView }>('/api/orders/track', {
          method: 'POST',
          body: JSON.stringify({ orderNumber: ordNum.trim(), phone: phoneNum.trim() }),
        });
        setTracked(res.order);
        const nextParams = new URLSearchParams({
          orderNumber: ordNum.trim().toUpperCase(),
          phone: phoneNum.trim(),
        });
        router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
      } catch (err) {
        if (!silent) {
          setTracked(null);
          setError(err instanceof Error ? err.message : 'Unable to locate order.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [router, pathname]
  );

  // Auto-load if URL params provided
  useEffect(() => {
    const qOrder = searchParams?.get('orderNumber');
    const qPhone = searchParams?.get('phone');
    if (qOrder && qPhone) {
      void lookupOrder(qOrder, qPhone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll every 15s while an active order is displayed so updates appear live
  useEffect(() => {
    if (!tracked || ['DELIVERED', 'CANCELLED', 'RETURNED'].includes(tracked.status)) return;
    const interval = window.setInterval(() => {
      void lookupOrder(tracked.orderNumber, phone, true);
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [tracked, phone, lookupOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupOrder(orderNumber, phone);
  };

  const isExceptionStatus =
    tracked && ['CANCELLED', 'DELIVERY_FAILED', 'RETURNED'].includes(tracked.status);
  const currentStepIndex = tracked ? ORDER_TIMELINE_STEPS.indexOf(tracked.status) : -1;

  return (
    <div>
      <section className="bg-[#292929] text-white py-12 border-b border-white/10">
        <div className="w-full px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Live Delivery Tracking
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold">
            Track Your Order
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#E5E4E4]/85 max-w-2xl">
            Enter your Order ID and registered phone number to inspect live dispatch milestones,
            delivery notes, and estimated arrival.
          </p>
        </div>
      </section>

      <div className="w-full px-4 sm:px-6 py-10">
        {/* Tracking Lookup Form */}
        <form
          onSubmit={handleSubmit}
          className="border border-[#E5E4E4] bg-white p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-5">
            <label htmlFor="trk-order-id" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Order ID *
            </label>
            <input
              id="trk-order-id"
              type="text"
              required
              placeholder="e.g. STH-2026-1001"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="trk-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Registered Phone Number *
            </label>
            <input
              id="trk-phone"
              type="tel"
              required
              placeholder="e.g. 0771234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full px-5 py-2.5 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              {loading ? 'Checking...' : 'Track Order'}
            </button>
          </div>
        </form>

        {/* Quick Sample Helper for Testing */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6B6B]">
          <span>
            Sample demo order:{' '}
            <button
              type="button"
              onClick={() => {
                setOrderNumber('STH-2026-1001');
                setPhone('0771234567');
                void lookupOrder('STH-2026-1001', '0771234567');
              }}
              className="font-mono font-semibold text-[#292929] underline hover:text-[#E83339]"
            >
              STH-2026-1001 (0771234567)
            </button>
          </span>
          {tracked && (
            <button
              type="button"
              onClick={() => void lookupOrder(tracked.orderNumber, phone)}
              className="inline-flex items-center gap-1 font-semibold text-[#292929] hover:text-[#E83339]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Status
            </button>
          )}
        </div>

        {error && (
          <div className="mt-6 p-4 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
            {error}
          </div>
        )}

        {/* Tracking Result Panel */}
        {tracked && (
          <div className="mt-8 space-y-6" data-testid="tracking-result">
            {/* Summary Header */}
            <div className="border border-[#E5E4E4] bg-white p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E4E4]">
                <div>
                  <p className="text-xs text-[#6B6B6B]">Order Number</p>
                  <h2 className="font-mono text-2xl font-bold text-[#292929]">
                    {tracked.orderNumber}
                  </h2>
                  <p className="text-xs text-[#6B6B6B] mt-1">
                    Placed on {new Date(tracked.createdAt).toLocaleString()} · Customer:{' '}
                    {tracked.customerName}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-[#6B6B6B]">Current Status</p>
                  <p className="mt-1 text-lg font-bold text-[#E83339]">
                    {ORDER_STATUS_LABELS[tracked.status]}
                  </p>
                  {tracked.delivery.estimatedDeliveryDate && (
                    <p className="text-xs text-[#6B6B6B] mt-0.5 font-mono">
                      Est. Delivery: {tracked.delivery.estimatedDeliveryDate}
                    </p>
                  )}
                </div>
              </div>

              {/* 7-Stage Visual Progress Timeline */}
              {isExceptionStatus ? (
                <div className="mt-6 p-4 border border-[#E83339] bg-[#FEF2F2] flex items-center gap-3 text-sm text-[#292929]">
                  <AlertTriangle className="w-5 h-5 text-[#E83339] shrink-0" />
                  <div>
                    <p className="font-bold">Status: {ORDER_STATUS_LABELS[tracked.status]}</p>
                    <p className="text-xs text-[#6B6B6B] mt-0.5">
                      Please review the tracking log below or contact Sisira Tyre House support for
                      assistance.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-8 relative">
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute top-4 left-[7%] right-[7%] h-0.5 bg-[#E5E4E4]"
                  >
                    <div
                      className="h-full bg-[#292929] transition-all duration-300"
                      style={{
                        width: `${
                          currentStepIndex <= 0
                            ? 0
                            : Math.min(
                                100,
                                (currentStepIndex / (ORDER_TIMELINE_STEPS.length - 1)) * 100
                              )
                        }%`,
                      }}
                    />
                  </div>
                  <ol className="relative grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {ORDER_TIMELINE_STEPS.map((step, idx) => {
                      const completed = currentStepIndex >= idx;
                      const active = currentStepIndex === idx;
                      return (
                        <li key={step} className="relative flex flex-col items-start sm:items-center text-left sm:text-center">
                          <div
                            className={`relative z-10 w-8 h-8 flex items-center justify-center font-mono text-xs font-bold border transition-colors ${
                              active
                                ? 'bg-[#E83339] border-[#E83339] text-white'
                                : completed
                                  ? 'bg-[#292929] border-[#292929] text-white'
                                  : 'bg-white border-[#E5E4E4] text-[#9E9A9A]'
                            }`}
                          >
                            {completed ? <Check className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`mt-2 text-xs font-semibold leading-tight ${
                              active
                                ? 'text-[#E83339]'
                                : completed
                                  ? 'text-[#292929]'
                                  : 'text-[#9E9A9A]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[step]}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* Delivery & Payment Info */}
              <div className="mt-8 pt-6 border-t border-[#E5E4E4] grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#E83339] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold text-[#6B6B6B] uppercase">Delivery Address</p>
                    <p className="mt-0.5 text-[#292929]">{tracked.deliveryAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#E83339] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold text-[#6B6B6B] uppercase">Delivery Assignment</p>
                    <p className="mt-0.5 text-[#292929]">
                      {tracked.delivery.driverName || 'Pending driver assignment'}
                    </p>
                    {tracked.delivery.deliveryNotes && (
                      <p className="text-xs text-[#6B6B6B] mt-0.5">{tracked.delivery.deliveryNotes}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Package className="w-4 h-4 text-[#E83339] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold text-[#6B6B6B] uppercase">Payment Summary</p>
                    <p className="mt-0.5 text-[#292929] font-mono font-semibold tabular-nums">
                      {formatLkr(tracked.total)}
                    </p>
                    <p className="text-xs text-[#6B6B6B] mt-0.5">
                      {tracked.paymentMethod.replace(/_/g, ' ')} · {tracked.paymentStatus}
                    </p>
                  </div>
                </div>
              </div>

              {/* Optional Live GPS Location (ONLY shown when real coordinates were shared by driver) */}
              {tracked.delivery.gpsEnabled && tracked.delivery.lastLocation && (
                <div className="mt-6 p-4 bg-[#F7F7F7] border border-[#E5E4E4] text-xs text-[#292929]">
                  <p className="font-semibold">
                    Live Delivery Location Shared by {tracked.delivery.driverName || 'Driver'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-[#6B6B6B]">
                    Coordinates: {tracked.delivery.lastLocation.lat.toFixed(5)},{' '}
                    {tracked.delivery.lastLocation.lng.toFixed(5)} · Updated{' '}
                    {new Date(tracked.delivery.lastLocation.updatedAt).toLocaleTimeString()}
                  </p>
                </div>
              )}
            </div>

            {/* Tracking History & Ordered Items */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 border border-[#E5E4E4] bg-white p-6">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929] mb-4">
                  Tracking History
                </h3>
                <ol className="space-y-4">
                  {[...tracked.trackingHistory].reverse().map((event) => (
                    <li
                      key={event.id}
                      className="pb-4 border-b border-[#E5E4E4] last:border-b-0 last:pb-0 flex items-start gap-3"
                    >
                      <Clock className="w-4 h-4 text-[#E83339] shrink-0 mt-1" />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#292929]">
                            {ORDER_STATUS_LABELS[event.status]}
                          </span>
                          <span className="font-mono text-xs text-[#6B6B6B] tabular-nums">
                            {new Date(event.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#6B6B6B]">{event.note}</p>
                        <p className="mt-0.5 text-xs text-[#9E9A9A]">Updated by {event.updatedBy}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="lg:col-span-5 border border-[#E5E4E4] bg-white p-6">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929] mb-4">
                  Ordered Tyres
                </h3>
                <ul className="divide-y divide-[#E5E4E4] text-sm">
                  {tracked.items.map((item) => (
                    <li key={item.productId} className="py-3 flex justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#292929]">{item.name}</p>
                        <p className="text-xs font-mono text-[#6B6B6B]">
                          {item.brandName} · {item.sizeLabel} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums shrink-0">
                        {formatLkr(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
