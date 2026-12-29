'use client';

import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Save, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatLkr } from '../../lib/domain';
import type { Order, User, WebsiteContent } from '../../types/index';

interface ReportsResponse {
  summary: {
    totalRevenue: number;
    averageOrderValue: number;
    totalUnitsSold: number;
    totalStockValue: number;
    deliveryCompletionRate: number;
  };
  byCategory: Array<{ category: string; units: number; revenue: number }>;
  byBrand: Array<{ brand: string; units: number; revenue: number }>;
  orders: Order[];
  inventory: Array<{
    sku: string;
    name: string;
    brandName: string;
    stock: number;
    lowStockThreshold: number;
    price: number;
  }>;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminReportsPage() {
  const { authFetch } = useAuth();
  const [report, setReport] = useState<ReportsResponse | null>(null);

  useEffect(() => {
    authFetch<ReportsResponse>('/api/admin/reports')
      .then((res) => setReport(res))
      .catch(() => {});
  }, [authFetch]);

  if (!report) {
    return <div className="h-64 bg-white border border-[#E5E4E4] animate-pulse" />;
  }

  const exportOrdersCsv = () => {
    downloadCsv('sisira-orders-report.csv', [
      ['Order Number', 'Date', 'Customer', 'District', 'Status', 'Payment', 'Total (LKR)'],
      ...report.orders.map((o) => [
        o.orderNumber,
        o.createdAt.slice(0, 10),
        o.customer.fullName,
        o.customer.district,
        o.status,
        `${o.paymentMethod} (${o.paymentStatus})`,
        String(o.total),
      ]),
    ]);
  };

  const exportInventoryCsv = () => {
    downloadCsv('sisira-inventory-report.csv', [
      ['SKU', 'Product', 'Brand', 'Stock', 'Low Threshold', 'Unit Price (LKR)'],
      ...report.inventory.map((i) => [
        i.sku,
        i.name,
        i.brandName,
        String(i.stock),
        String(i.lowStockThreshold),
        String(i.price),
      ]),
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
            Reports & Business Analytics
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            Revenue performance by tyre brand & category with CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportOrdersCsv}
            className="px-4 py-2 bg-[#292929] hover:bg-[#1C1C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Orders CSV
          </button>
          <button
            type="button"
            onClick={exportInventoryCsv}
            className="px-4 py-2 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Inventory CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ['Total Revenue', formatLkr(report.summary.totalRevenue)],
          ['Avg. Order Value', formatLkr(report.summary.averageOrderValue)],
          ['Tyres Sold', String(report.summary.totalUnitsSold)],
          ['Inventory Value', formatLkr(report.summary.totalStockValue)],
          ['Delivery Completion', `${report.summary.deliveryCompletionRate}%`],
        ].map(([label, val]) => (
          <div key={label} className="bg-white border border-[#E5E4E4] p-4">
            <p className="text-xs text-[#6B6B6B]">{label}</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#292929] tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Revenue by Brand (LKR)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.byBrand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E4E4" />
                <XAxis dataKey="brand" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: unknown) => formatLkr(Number(val))} />
                <Bar dataKey="revenue" fill="#292929" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E4E4] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
            Revenue by Category (LKR)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E4E4" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: unknown) => formatLkr(Number(val))} />
                <Bar dataKey="revenue" fill="#E83339" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { authFetch } = useAuth();
  const { notify, refreshBootstrap } = useStore();
  const [content, setContent] = useState<WebsiteContent | null>(null);
  const [staff, setStaff] = useState<User[]>([]);
  const [saving, setSaving] = useState(false);

  // New staff form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState<'DELIVERY' | 'ADMIN'>('DELIVERY');
  const [staffPassword, setStaffPassword] = useState('');

  const load = async () => {
    const res = await authFetch<{ content: WebsiteContent; staff: User[] }>('/api/admin/content');
    setContent(res.content);
    setStaff(res.staff);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return;
    setSaving(true);
    try {
      await authFetch('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify(content),
      });
      await refreshBootstrap();
      notify('Website content and store settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authFetch('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          fullName: staffName,
          email: staffEmail,
          phone: staffPhone,
          role: staffRole,
          password: staffPassword,
        }),
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setStaffPassword('');
      notify('Staff account created.', 'success');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create staff account.', 'error');
    }
  };

  if (!content) return <div className="h-64 bg-white border border-[#E5E4E4] animate-pulse" />;

  return (
    <div className="space-y-8">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Website Content & Store Settings
      </h1>

      <form onSubmit={handleSaveContent} className="bg-white border border-[#E5E4E4] p-6 space-y-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
          Homepage, About & Contact Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Hero Headline</label>
            <input
              type="text"
              value={content.heroHeadline}
              onChange={(e) => setContent({ ...content, heroHeadline: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">
              Free Delivery Threshold (LKR)
            </label>
            <input
              type="number"
              value={content.freeDeliveryThreshold}
              onChange={(e) =>
                setContent({ ...content, freeDeliveryThreshold: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4] font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#292929] mb-1">Hero Subheadline</label>
          <textarea
            rows={2}
            value={content.heroSubheadline}
            onChange={(e) => setContent({ ...content, heroSubheadline: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Business Address</label>
            <input
              type="text"
              value={content.businessAddress}
              onChange={(e) => setContent({ ...content, businessAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Business Phone</label>
            <input
              type="text"
              value={content.businessPhone}
              onChange={(e) => setContent({ ...content, businessPhone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Business Email</label>
            <input
              type="email"
              value={content.businessEmail}
              onChange={(e) => setContent({ ...content, businessEmail: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Opening Hours</label>
            <input
              type="text"
              value={content.openingHours}
              onChange={(e) => setContent({ ...content, openingHours: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#292929] mb-1">About Us Introduction</label>
          <textarea
            rows={2}
            value={content.aboutIntro}
            onChange={(e) => setContent({ ...content, aboutIntro: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={content.enableCod}
              onChange={(e) => setContent({ ...content, enableCod: e.target.checked })}
              className="accent-[#E83339]"
            />
            Enable Cash on Delivery
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={content.enablePayHere}
              onChange={(e) => setContent({ ...content, enablePayHere: e.target.checked })}
              className="accent-[#E83339]"
            />
            Enable PayHere Online
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={content.enableBankTransfer}
              onChange={(e) => setContent({ ...content, enableBankTransfer: e.target.checked })}
              className="accent-[#E83339]"
            />
            Enable Bank Transfer
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Website Content'}
        </button>
      </form>

      {/* Staff Accounts Management */}
      <div className="bg-white border border-[#E5E4E4] p-6 space-y-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
          Staff & Delivery Personnel Accounts
        </h2>

        <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E5E4E4]"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E5E4E4]"
          />
          <input
            type="tel"
            required
            placeholder="Phone"
            value={staffPhone}
            onChange={(e) => setStaffPhone(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E5E4E4]"
          />
          <select
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as 'DELIVERY' | 'ADMIN')}
            className="px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
          >
            <option value="DELIVERY">Delivery Rider</option>
            <option value="ADMIN">Administrator</option>
          </select>
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (8+)"
            value={staffPassword}
            onChange={(e) => setStaffPassword(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E5E4E4]"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#292929] hover:bg-[#1C1C1C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Staff
          </button>
        </form>

        <ul className="divide-y divide-[#E5E4E4] text-xs">
          {staff.map((s) => (
            <li key={s.id} className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-[#292929]">{s.fullName}</span>
                <span className="mx-2 text-[#9E9A9A]">·</span>
                <span className="font-mono text-[#6B6B6B]">{s.email}</span>
              </div>
              <span className="font-mono font-semibold text-[#E83339]">{s.role}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
