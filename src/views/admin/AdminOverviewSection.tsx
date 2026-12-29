'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Bell, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatLkr, ORDER_STATUS_LABELS } from '../../lib/domain';
import type { AuditLog, NotificationItem, Order, Product, User } from '../../types/index';

interface OverviewResponse {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    deliveredOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  salesChart: Array<{ date: string; revenue: number; orders: number }>;
  statusCounts: Record<string, number>;
  recentOrders: Order[];
  recentCustomers: User[];
  bestSellingProducts: Array<{ productId: string; name: string; units: number; revenue: number }>;
  lowStockProducts: Product[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
}

export function AdminOverviewSection() {
  const { authFetch } = useAuth();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    authFetch<OverviewResponse>('/api/admin/overview')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markAllRead = async () => {
    await authFetch('/api/admin/notifications/read-all', { method: 'POST' });
    load();
  };

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 bg-white border border-[#E5E4E4] animate-pulse" />
        ))}
      </div>
    );
  }

  const kpiCards = [
    { label: 'Total Revenue', value: formatLkr(data.kpis.totalRevenue), accent: true },
    { label: 'Total Orders', value: String(data.kpis.totalOrders) },
    { label: 'Pending Orders', value: String(data.kpis.pendingOrders) },
    { label: 'Confirmed / Active', value: String(data.kpis.confirmedOrders) },
    { label: 'Delivered Orders', value: String(data.kpis.deliveredOrders) },
    { label: 'Total Customers', value: String(data.kpis.totalCustomers) },
    { label: 'Total Products', value: String(data.kpis.totalProducts) },
    { label: 'Low Stock Alerts', value: String(data.kpis.lowStockCount), warn: data.kpis.lowStockCount > 0 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
          Store Operations Overview
        </h1>
        <p className="text-sm text-[#6B6B6B]">
          Live metrics computed from Sisira Tyre House orders, inventory, and customer records.
        </p>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="bg-white border border-[#E5E4E4] p-5">
            <p className="text-xs text-[#6B6B6B]">{card.label}</p>
            <p
              className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                card.accent || card.warn ? 'text-[#E83339]' : 'text-[#292929]'
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sales Chart & Order Status Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Sales Revenue Overview (LKR)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E4E4" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B6B6B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B6B6B' }} />
                <Tooltip
                  formatter={(val: unknown) => [formatLkr(Number(val)), 'Revenue']}
                  contentStyle={{ border: '1px solid #E5E4E4', fontSize: 12 }}
                />
                <Bar dataKey="revenue" fill="#E83339" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Order Status Summary
          </h2>
          <ul className="divide-y divide-[#E5E4E4] text-sm">
            {Object.entries(data.statusCounts).map(([status, count]) => (
              <li key={status} className="py-2.5 flex items-center justify-between">
                <span className="text-[#292929]">
                  {ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] || status}
                </span>
                <span className="font-mono font-bold text-[#292929] tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Orders & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E5E4E4] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
              Recent Orders
            </h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-[#E83339] hover:underline">
              Manage all orders
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
                  <th className="py-2.5 pr-3">Order #</th>
                  <th className="py-2.5 pr-3">Customer</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Payment</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E4E4]">
                {data.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F7F7F7]">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#292929] whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-2.5 pr-3 text-[#292929]">{order.customer.fullName}</td>
                    <td
                      className={`py-2.5 pr-3 font-semibold whitespace-nowrap ${
                        order.status === 'DELIVERED'
                          ? 'text-[#15803D]'
                          : ['ORDER_CONFIRMED', 'PROCESSING'].includes(order.status)
                            ? 'text-[#292929]'
                            : 'text-[#E83339]'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </td>
                    <td className="py-2.5 pr-3 text-[#6B6B6B] whitespace-nowrap">
                      {order.paymentMethod} · {order.paymentStatus}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {formatLkr(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E4E4] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#E83339]" />
              Low Stock Alerts
            </h2>
            <Link href="/admin/inventory" className="text-xs font-semibold text-[#E83339] hover:underline">
              Restock
            </Link>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-[#15803D] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> All products are above stock thresholds.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E4E4] text-xs">
              {data.lowStockProducts.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#292929]">{p.name}</p>
                    <p className="font-mono text-[#6B6B6B]">{p.sku}</p>
                  </div>
                  <span className="font-mono font-bold text-[#E83339] tabular-nums shrink-0">
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Best Sellers, Notifications & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Best-Selling Tyres
          </h2>
          <ul className="divide-y divide-[#E5E4E4] text-xs">
            {data.bestSellingProducts.map((item) => (
              <li key={item.productId} className="py-2.5 flex justify-between gap-2">
                <span className="font-medium text-[#292929]">{item.name}</span>
                <span className="font-mono font-semibold text-[#292929] tabular-nums shrink-0">
                  {item.units} units · {formatLkr(item.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E4E4] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#E83339]" />
              Notifications
            </h2>
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="text-xs text-[#6B6B6B] hover:text-[#292929] underline"
            >
              Mark all read
            </button>
          </div>
          <ul className="divide-y divide-[#E5E4E4] text-xs">
            {data.notifications.slice(0, 6).map((n) => (
              <li key={n.id} className="py-2.5">
                <p className={`font-semibold ${n.read ? 'text-[#6B6B6B]' : 'text-[#292929]'}`}>
                  {n.title}
                </p>
                <p className="text-[#6B6B6B] mt-0.5">{n.message}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Recent Audit Trail
          </h2>
          <ul className="divide-y divide-[#E5E4E4] text-xs">
            {data.auditLogs.slice(0, 6).map((log) => (
              <li key={log.id} className="py-2.5">
                <div className="flex justify-between gap-2">
                  <span className="font-mono font-semibold text-[#292929]">{log.action}</span>
                  <span className="text-[#9E9A9A] font-mono">{log.timestamp.slice(11, 16)}</span>
                </div>
                <p className="text-[#6B6B6B] mt-0.5">{log.details}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
