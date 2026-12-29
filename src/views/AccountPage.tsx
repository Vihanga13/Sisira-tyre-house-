'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatLkr, ORDER_STATUS_LABELS, SRI_LANKA_DISTRICTS } from '../lib/domain';
import type { Order, User } from '../types/index';

export function AccountPage() {
  const { user, loadingStatus, authFetch, logout, setUserDirect } = useAuth();
  const { notify } = useStore();
  const pathname = usePathname() || '/account';
  const router = useRouter();
  const params = useParams();
  const orderDetailId =
    typeof params?.id === 'string'
      ? params.id
      : Array.isArray(params?.id)
        ? params.id[0]
        : undefined;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile fields
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [vehicleInfo, setVehicleInfo] = useState(user?.vehicleInfo || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address Form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState(user?.fullName || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('Colombo');
  const [addrPostal, setAddrPostal] = useState('');
  const [addingAddr, setAddingAddr] = useState(false);

  const activeSection = pathname.includes('/addresses')
    ? 'addresses'
    : pathname.includes('/profile')
      ? 'profile'
      : 'orders';

  useEffect(() => {
    if (loadingStatus) return;
    if (!user) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
      return;
    }
    setFullName(user.fullName);
    setPhone(user.phone);
    setVehicleInfo(user.vehicleInfo || '');
    setAddrRecipient(user.fullName);
    setAddrPhone(user.phone);

    setLoadingOrders(true);
    authFetch<{ orders: Order[] }>('/api/account/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [loadingStatus, user, authFetch, pathname, router]);

  if (loadingStatus || !user) {
    return null;
  }

  const selectedOrder = orderDetailId
    ? orders.find((o) => o.id === orderDetailId || o.orderNumber === orderDetailId)
    : null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authFetch<{ user: User }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone, vehicleInfo }),
      });
      setUserDirect(res.user);
      notify('Profile updated successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingAddr(true);
    try {
      const res = await authFetch<{ user: User }>('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          recipientName: addrRecipient,
          phone: addrPhone,
          line1: addrLine1,
          city: addrCity,
          district: addrDistrict,
          postalCode: addrPostal,
          isDefault: user.addresses.length === 0,
        }),
      });
      setUserDirect(res.user);
      setAddrLine1('');
      setAddrCity('');
      setAddrPostal('');
      notify('Delivery address saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to add address.', 'error');
    } finally {
      setAddingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await authFetch<{ user: User }>(`/api/account/addresses/${id}`, {
        method: 'DELETE',
      });
      setUserDirect(res.user);
      notify('Address removed.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete address.', 'error');
    }
  };

  const handleSignOut = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="w-full px-4 sm:px-6 py-10">
      <div className="pb-6 border-b border-[#E5E4E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Customer Account
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold text-[#292929]">
            {user.fullName}
          </h1>
          <p className="text-xs text-[#6B6B6B] mt-1 font-mono">
            {user.email} · {user.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="px-4 py-2 bg-[#292929] text-white text-xs font-semibold hover:bg-[#1C1C1C]"
            >
              Open Admin Dashboard
            </Link>
          )}
          {user.role === 'DELIVERY' && (
            <Link
              href="/delivery"
              className="px-4 py-2 bg-[#292929] text-white text-xs font-semibold hover:bg-[#1C1C1C]"
            >
              Open Delivery Portal
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="px-4 py-2 border border-[#E5E4E4] hover:border-[#292929] text-xs font-semibold text-[#292929] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Account Navigation */}
        <aside className="lg:col-span-3 space-y-1.5">
          {[
            { id: 'orders', label: 'My Orders', to: '/account/orders', icon: Package },
            { id: 'addresses', label: 'Delivery Addresses', to: '/account/addresses', icon: MapPin },
            { id: 'profile', label: 'Profile Settings', to: '/account/profile', icon: UserIcon },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = activeSection === nav.id;
            return (
              <Link
                key={nav.id}
                href={nav.to}
                className={`flex items-center gap-2.5 px-4 py-3 text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-[#292929] text-white border-[#292929]'
                    : 'bg-white text-[#292929] border-[#E5E4E4] hover:border-[#292929]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {nav.label}
              </Link>
            );
          })}
        </aside>

        {/* Section Content */}
        <div className="lg:col-span-9">
          {activeSection === 'orders' && (
            <div className="space-y-5">
              {selectedOrder ? (
                <div className="border border-[#E5E4E4] bg-white p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E5E4E4] pb-4">
                    <div>
                      <Link href="/account/orders" className="text-xs text-[#E83339] hover:underline">
                        Back to all orders
                      </Link>
                      <h2 className="mt-1 font-mono text-xl font-bold text-[#292929]">
                        {selectedOrder.orderNumber}
                      </h2>
                    </div>
                    <Link
                      href={`/track-order?orderNumber=${encodeURIComponent(
                        selectedOrder.orderNumber
                      )}&phone=${encodeURIComponent(selectedOrder.customer.phone)}`}
                      className="px-4 py-2 bg-[#E83339] text-white text-xs font-semibold"
                    >
                      Open Live Tracker
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#6B6B6B]">Order Status</p>
                      <p className="font-semibold text-[#292929]">
                        {ORDER_STATUS_LABELS[selectedOrder.status]}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#6B6B6B]">Payment</p>
                      <p className="font-semibold text-[#292929]">
                        {selectedOrder.paymentMethod.replace(/_/g, ' ')} · {selectedOrder.paymentStatus}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#6B6B6B]">Total</p>
                      <p className="font-mono font-bold text-[#E83339] tabular-nums">
                        {formatLkr(selectedOrder.total)}
                      </p>
                    </div>
                  </div>

                  <ul className="divide-y divide-[#E5E4E4] text-sm">
                    {selectedOrder.items.map((item) => (
                      <li key={item.productId} className="py-2.5 flex justify-between">
                        <span>
                          {item.name} ({item.sizeLabel}) × {item.quantity}
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatLkr(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
                    Order History
                  </h2>
                  {loadingOrders ? (
                    <div className="h-40 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
                  ) : orders.length === 0 ? (
                    <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-10 text-center">
                      <p className="text-sm font-semibold text-[#292929]">No orders placed yet</p>
                      <Link
                        href="/shop"
                        className="mt-4 inline-block px-5 py-2.5 bg-[#E83339] text-white text-xs font-semibold"
                      >
                        Browse Tyres
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="border border-[#E5E4E4] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6B6B]">
                              <span className="font-mono font-bold text-[#292929]">
                                {order.orderNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{order.createdAt.slice(0, 10)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#E83339]">
                                {ORDER_STATUS_LABELS[order.status]}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm text-[#292929]">
                              {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                            </p>
                            <p className="mt-1 text-xs text-[#6B6B6B]">
                              Payment: {order.paymentMethod.replace(/_/g, ' ')} ({order.paymentStatus})
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-sm font-bold text-[#292929] tabular-nums">
                              {formatLkr(order.total)}
                            </span>
                            <Link
                              href={`/account/orders/${order.id}`}
                              className="px-3.5 py-2 border border-[#E5E4E4] hover:border-[#292929] text-xs font-semibold"
                            >
                              Details
                            </Link>
                            <Link
                              href={`/track-order?orderNumber=${encodeURIComponent(
                                order.orderNumber
                              )}&phone=${encodeURIComponent(order.customer.phone)}`}
                              className="px-3.5 py-2 bg-[#E83339] text-white text-xs font-semibold"
                            >
                              Track
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeSection === 'addresses' && (
            <div className="space-y-6">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
                Saved Delivery Addresses
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.addresses.map((addr) => (
                  <div key={addr.id} className="border border-[#E5E4E4] bg-white p-5 flex justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-bold text-[#292929]">
                        {addr.label}{' '}
                        {addr.isDefault && (
                          <span className="text-xs font-semibold text-[#E83339] ml-1">· Default</span>
                        )}
                      </p>
                      <p className="mt-1 text-[#292929]">{addr.recipientName}</p>
                      <p className="text-xs text-[#6B6B6B] mt-0.5">{addr.line1}</p>
                      <p className="text-xs text-[#6B6B6B]">
                        {addr.city}, {addr.district} {addr.postalCode}
                      </p>
                      <p className="text-xs font-mono text-[#6B6B6B] mt-1">{addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label} address`}
                      className="text-[#9E9A9A] hover:text-[#E83339] self-start p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="border border-[#E5E4E4] bg-[#F7F7F7] p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#292929] uppercase tracking-wider">
                  Add New Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Label (Home, Office)"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Recipient Name"
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Street address"
                  value={addrLine1}
                  onChange={(e) => setAddrLine1(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <select
                    value={addrDistrict}
                    onChange={(e) => setAddrDistrict(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                  >
                    {SRI_LANKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Postal Code"
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E4E4] font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingAddr}
                  className="px-5 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {addingAddr ? 'Saving...' : 'Save Address'}
                </button>
              </form>
            </div>
          )}

          {activeSection === 'profile' && (
            <form onSubmit={handleSaveProfile} className="border border-[#E5E4E4] bg-white p-6 space-y-4 max-w-xl">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
                Profile Information
              </h2>
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold text-[#292929] mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4]"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#292929] mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4]"
                />
              </div>
              <div>
                <label htmlFor="prof-vehicle" className="block text-xs font-semibold text-[#292929] mb-1">
                  Primary Vehicle & Tyre Size
                </label>
                <input
                  id="prof-vehicle"
                  type="text"
                  value={vehicleInfo}
                  onChange={(e) => setVehicleInfo(e.target.value)}
                  placeholder="Toyota Corolla (205/55 R16)"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4]"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
