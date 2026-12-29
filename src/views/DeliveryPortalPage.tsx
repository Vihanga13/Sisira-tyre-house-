'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  LocateFixed,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatLkr, getAllowedStatusUpdates, ORDER_STATUS_LABELS } from '../lib/domain';
import type { Order, OrderStatus } from '../types/index';

export function DeliveryPortalPage() {
  const { user, loadingStatus, authFetch, logout } = useAuth();
  const { notify } = useStore();
  const router = useRouter();

  const [deliveries, setDeliveries] = useState<Order[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED' | 'FAILED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [noteByOrder, setNoteByOrder] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch<{ deliveries: Order[] }>('/api/delivery/assignments');
      setDeliveries(res.deliveries);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load assigned deliveries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authFetch, notify]);

  useEffect(() => {
    if (loadingStatus) return;
    if (!user) {
      router.replace('/login?from=%2Fdelivery');
      return;
    }
    if (user.role === 'DELIVERY' || user.role === 'ADMIN') {
      void loadAssignments();
    }
  }, [loadingStatus, user, loadAssignments, router]);

  if (loadingStatus || !user) {
    return null;
  }
  if (user.role !== 'DELIVERY' && user.role !== 'ADMIN') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#292929]">Delivery Personnel Access Required</h1>
        <p className="mt-2 text-sm text-[#6B6B6B]">
          Only authorized Sisira Tyre House delivery riders can access this dashboard.
        </p>
        <Link href="/" className="mt-6 inline-block px-6 py-3 bg-[#E83339] text-white text-sm font-semibold">
          Return to Storefront
        </Link>
      </div>
    );
  }

  const handleAccept = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await authFetch(`/api/delivery/assignments/${orderId}/accept`, { method: 'POST' });
      notify('Delivery assignment accepted.', 'success');
      await loadAssignments();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to accept delivery.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusUpdate = async (orderId: string, nextStatus: OrderStatus) => {
    const note = (noteByOrder[orderId] || '').trim() || `Marked as ${ORDER_STATUS_LABELS[nextStatus]} by rider.`;
    setBusyId(orderId);
    try {
      await authFetch(`/api/delivery/assignments/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note }),
      });
      setNoteByOrder((prev) => ({ ...prev, [orderId]: '' }));
      notify(`Updated status to ${ORDER_STATUS_LABELS[nextStatus]}`, 'success');
      await loadAssignments();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleShareRealGps = (order: Order) => {
    if (order.delivery.gpsEnabled) {
      setBusyId(order.id);
      authFetch(`/api/delivery/assignments/${order.id}/location`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: false }),
      })
        .then(() => {
          notify('Stopped sharing live GPS location.', 'info');
          void loadAssignments();
        })
        .finally(() => setBusyId(null));
      return;
    }

    if (!navigator.geolocation) {
      notify('Browser geolocation is unavailable on this device. Status-based tracking remains active.', 'info');
      return;
    }

    setBusyId(order.id);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await authFetch(`/api/delivery/assignments/${order.id}/location`, {
            method: 'PATCH',
            body: JSON.stringify({
              enabled: true,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            }),
          });
          notify('Shared verified live GPS coordinates with customer.', 'success');
          await loadAssignments();
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Unable to share GPS.', 'error');
        } finally {
          setBusyId(null);
        }
      },
      () => {
        setBusyId(null);
        notify('Location permission was denied. Status-based tracking remains active.', 'info');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const pendingCount = deliveries.filter(
    (d) => !['DELIVERED', 'CANCELLED', 'DELIVERY_FAILED', 'RETURNED'].includes(d.status)
  ).length;
  const completedCount = deliveries.filter((d) => d.status === 'DELIVERED').length;
  const failedCount = deliveries.filter((d) => ['DELIVERY_FAILED', 'RETURNED'].includes(d.status)).length;

  const filteredDeliveries = deliveries.filter((d) => {
    if (filter === 'PENDING') {
      return !['DELIVERED', 'CANCELLED', 'DELIVERY_FAILED', 'RETURNED'].includes(d.status);
    }
    if (filter === 'COMPLETED') return d.status === 'DELIVERED';
    if (filter === 'FAILED') return ['DELIVERY_FAILED', 'RETURNED'].includes(d.status);
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F7F7F7]">
      <header className="bg-[#292929] text-white border-b border-white/10">
        <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandLogo variant="dark" size="sm" />
            </Link>
            <span className="hidden sm:inline text-xs font-semibold text-[#E83339] uppercase tracking-wider">
              Delivery Portal
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#E5E4E4] hidden sm:inline">{user.fullName}</span>
            {user.role === 'ADMIN' && (
              <Link href="/admin" className="text-[#E5E4E4] hover:text-white underline">
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              className="px-3 py-1.5 border border-white/25 hover:bg-white/10 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
              Assigned Deliveries
            </h1>
            <p className="text-sm text-[#6B6B6B]">
              Update dispatch progress so customers see live status changes immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAssignments()}
            className="px-4 py-2 bg-white border border-[#E5E4E4] hover:border-[#292929] text-xs font-semibold inline-flex items-center gap-1.5 self-start"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Assignments
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Assigned', deliveries.length],
            ['Pending Deliveries', pendingCount],
            ['Completed', completedCount],
            ['Failed / Returned', failedCount],
          ].map(([label, val]) => (
            <div key={String(label)} className="bg-white border border-[#E5E4E4] p-5">
              <p className="text-xs text-[#6B6B6B]">{label}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#292929] tabular-nums">{val}</p>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="inline-flex bg-white border border-[#E5E4E4] p-1">
          {(['ALL', 'PENDING', 'COMPLETED', 'FAILED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 text-xs font-semibold transition-colors ${
                filter === tab ? 'bg-[#292929] text-white' : 'text-[#6B6B6B] hover:text-[#292929]'
              }`}
            >
              {tab === 'ALL'
                ? 'All'
                : tab === 'PENDING'
                  ? 'Pending'
                  : tab === 'COMPLETED'
                    ? 'Completed'
                    : 'Failed'}
            </button>
          ))}
        </div>

        {/* Delivery Cards */}
        {loading ? (
          <div className="h-44 bg-white border border-[#E5E4E4] animate-pulse" />
        ) : filteredDeliveries.length === 0 ? (
          <div className="bg-white border border-[#E5E4E4] p-12 text-center">
            <Truck className="w-8 h-8 text-[#9E9A9A] mx-auto" />
            <p className="mt-3 text-sm font-semibold text-[#292929]">No deliveries in this view</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDeliveries.map((order) => {
              const allowed = getAllowedStatusUpdates(order.status, 'DELIVERY');
              return (
                <div key={order.id} className="bg-white border border-[#E5E4E4] p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E4E4]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6B6B]">
                        <span className="font-mono text-base font-bold text-[#292929]">
                          {order.orderNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#E83339]">
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {order.paymentMethod === 'COD'
                            ? `Collect COD: ${formatLkr(order.total)}`
                            : `Paid / ${order.paymentMethod.replace(/_/g, ' ')}`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#292929]">
                        {order.customer.fullName}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${order.customer.phone}`}
                        className="px-3.5 py-2 border border-[#E5E4E4] hover:border-[#292929] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#E83339]" />
                        {order.customer.phone}
                      </a>
                      {!['DELIVERED', 'CANCELLED'].includes(order.status) && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleShareRealGps(order)}
                          className={`px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 border ${
                            order.delivery.gpsEnabled
                              ? 'bg-[#292929] text-white border-[#292929]'
                              : 'border-[#E5E4E4] text-[#292929] hover:border-[#292929]'
                          }`}
                        >
                          <LocateFixed className="w-3.5 h-3.5 text-[#E83339]" />
                          {order.delivery.gpsEnabled ? 'Stop GPS Sharing' : 'Share Live GPS'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#E83339] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Address</p>
                        <p className="text-[#292929]">
                          {order.customer.address}, {order.customer.city}, {order.customer.district}{' '}
                          {order.customer.postalCode}
                        </p>
                        {order.customer.instructions && (
                          <p className="mt-1 text-xs text-[#6B6B6B]">
                            Note: {order.customer.instructions}
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Cargo</p>
                      <ul className="mt-1 space-y-1 text-xs text-[#292929]">
                        {order.items.map((item) => (
                          <li key={item.productId} className="font-mono">
                            {item.quantity}× {item.name} ({item.sizeLabel})
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Driver Actions */}
                  {allowed.length > 0 && (
                    <div className="pt-4 border-t border-[#E5E4E4] space-y-3">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          aria-label={`Delivery note for ${order.orderNumber}`}
                          placeholder="Add delivery note (e.g. Left depot, handed over to recipient)..."
                          value={noteByOrder[order.id] || ''}
                          onChange={(e) =>
                            setNoteByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          className="flex-1 px-3.5 py-2 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                        />
                        {!order.delivery.acceptedByDriver && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void handleAccept(order.id)}
                            className="px-4 py-2 bg-[#292929] hover:bg-[#1C1C1C] text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Accept Assignment
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {allowed.map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void handleStatusUpdate(order.id, nextStatus)}
                            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              nextStatus === 'DELIVERED'
                                ? 'bg-[#15803D] hover:bg-[#166534] text-white'
                                : nextStatus === 'DELIVERY_FAILED'
                                  ? 'bg-[#292929] hover:bg-[#1C1C1C] text-white'
                                  : 'bg-[#E83339] hover:bg-[#C82329] text-white'
                            }`}
                          >
                            Mark as {ORDER_STATUS_LABELS[nextStatus]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {order.status === 'DELIVERED' && (
                    <div className="pt-3 border-t border-[#E5E4E4] flex items-center gap-2 text-xs text-[#15803D] font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      Delivery completed on {new Date(order.updatedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
