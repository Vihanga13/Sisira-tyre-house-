'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Boxes,
  Building,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/layout/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/brands', label: 'Brands', icon: Building },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/deliveries', label: 'Deliveries', icon: Truck },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Content & Settings', icon: Settings },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loadingStatus, logout } = useAuth();
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loadingStatus && !user) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [loadingStatus, user, pathname, router]);

  if (loadingStatus || !user) {
    return null;
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#292929]">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-[#6B6B6B]">
          Your account ({user.role}) does not have permission to access the Admin Dashboard.
        </p>
        <Link href="/" className="mt-6 inline-block px-6 py-3 bg-[#E83339] text-white text-sm font-semibold">
          Return to Storefront
        </Link>
      </div>
    );
  }

  const currentLink =
    ADMIN_LINKS.find((l) => (l.end ? pathname === l.to : pathname.startsWith(l.to))) ||
    ADMIN_LINKS[0];

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#292929] text-white border-r border-white/10 shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <Link href="/admin">
            <BrandLogo variant="dark" size="sm" />
          </Link>
        </div>
        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = item.end ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E83339] text-white'
                    : 'text-[#E5E4E4] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2.5 text-xs">
          <div className="pb-2 border-b border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-[#9E9A9A]">Signed in as</p>
            <p className="mt-0.5 text-white font-medium truncate">{user.fullName}</p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 text-[#E5E4E4] hover:text-white py-1"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#E83339] shrink-0" />
            <span>View Customer Storefront</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="w-full flex items-center gap-2 text-left text-[#9E9A9A] hover:text-white py-1"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#292929] text-white flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <BrandLogo variant="dark" size="sm" />
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setSidebarOpen(false)}
                className="p-1 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive = item.end ? pathname === item.to : pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-[#E83339] text-white' : 'text-[#E5E4E4] hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E5E4E4] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-1.5 text-[#292929]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#6B6B6B] truncate">
              <span>Admin</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#292929]">{currentLink.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/delivery"
              className="hidden sm:inline-block px-3 py-1.5 text-xs font-semibold border border-[#E5E4E4] hover:border-[#292929] text-[#292929]"
            >
              Delivery Portal
            </Link>
            <Link
              href="/admin/products"
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#E83339] hover:bg-[#C82329] text-white whitespace-nowrap"
            >
              Manage Tyres
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full">{children}</main>
      </div>
    </div>
  );
}
