'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  Search,
  ShoppingCart,
  User as UserIcon,
  X,
  Phone,
  Mail,
  MapPin,
  Clock,
  Shield,
  Truck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';

export function StoreLayout({ children }: { children: React.ReactNode }) {
  const { bootstrap, cartCount } = useStore();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [promoDismissed, setPromoDismissed] = useState(false);

  const content = bootstrap?.content;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/shop', label: 'Shop' },
    { to: '/tyre-finder', label: 'Tyre Finder' },
    { to: '/track-order', label: 'Track Order' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
  ];

  const accountHref =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'DELIVERY'
        ? '/delivery'
        : user
          ? '/account'
          : '/login';

  const accountLabel =
    user?.role === 'ADMIN'
      ? 'Admin'
      : user?.role === 'DELIVERY'
        ? 'Delivery'
        : user
          ? 'Account'
          : 'Sign In';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#292929] overflow-x-hidden">
      {/* Optional slim dismissible promo strip (<= 40px) */}
      {content?.promoBannerActive && !promoDismissed && (
        <div className="bg-[#1C1C1C] text-white text-xs border-b border-white/10">
          <div className="w-full px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
            <p className="truncate text-[#E5E4E4]">{content.promoBannerText}</p>
            <button
              type="button"
              onClick={() => setPromoDismissed(true)}
              aria-label="Dismiss promotional announcement"
              className="text-[#9E9A9A] hover:text-white transition-colors shrink-0 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Charcoal Header — Clean 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#292929] text-white border-b border-white/10">
        <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Official Brand Wordmark */}
          <Link href="/" aria-label="Sisira Tyre House Home" className="shrink-0">
            <BrandLogo variant="dark" size="md" />
          </Link>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-white border-[#E83339]'
                      : 'text-[#E5E4E4] border-transparent hover:text-white hover:border-[#9E9A9A]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Functional Storefront Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search tyres"
              aria-expanded={searchOpen}
              className="p-2 text-[#E5E4E4] hover:text-white transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/cart"
              aria-label={`Shopping cart (${cartCount} items)`}
              className="relative p-2 text-[#E5E4E4] hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-5 h-5" />
              <span
                data-testid="header-cart-count"
                className="font-mono text-xs font-semibold tabular-nums bg-[#E83339] text-white min-w-[20px] h-5 px-1 inline-flex items-center justify-center rounded-sm"
              >
                {cartCount}
              </span>
            </Link>

            <Link
              href={accountHref}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#E83339] hover:bg-[#C82329] transition-colors whitespace-nowrap shrink-0 rounded-sm"
            >
              <UserIcon className="w-4 h-4" />
              <span>{accountLabel}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 text-[#E5E4E4] hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="bg-[#1C1C1C] border-t border-white/10">
            <form
              onSubmit={handleSearchSubmit}
              className="w-full px-4 sm:px-6 py-3 flex items-center gap-3"
            >
              <label htmlFor="header-tyre-search" className="sr-only">
                Search by tyre size, brand, or vehicle model
              </label>
              <input
                id="header-tyre-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tyre size (e.g. 205/55 R16), brand, or vehicle model..."
                autoFocus
                className="flex-1 bg-[#292929] text-white placeholder-[#9E9A9A] text-sm px-4 py-2.5 border border-[#9E9A9A]/30 focus:outline-none focus:border-[#E83339] rounded-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold rounded-sm whitespace-nowrap shrink-0 transition-colors"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Responsive Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#1C1C1C] border-t border-white/10 px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 text-sm font-medium rounded-sm ${
                    isActive ? 'bg-[#E83339] text-white' : 'text-[#E5E4E4] hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <Link
                href={accountHref}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 text-sm font-semibold text-white bg-[#E83339] text-center rounded-sm"
              >
                {accountLabel}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Official Charcoal Footer */}
      <footer className="bg-[#292929] text-[#E5E4E4] border-t border-white/10 mt-16">
        <div className="w-full px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <BrandLogo variant="dark" size="md" />
            <p className="text-sm text-[#9E9A9A] leading-relaxed">
              Genuine car, SUV, van, motorcycle, and commercial tyres with transparent LKR pricing,
              Tyre Finder precision matching, and trackable doorstep delivery across Sri Lanka.
            </p>
            <div className="flex items-center gap-4 pt-2 text-xs text-[#9E9A9A]">
              <Link href="/admin" className="inline-flex items-center gap-1 hover:text-white transition-colors">
                <Shield className="w-3.5 h-3.5 text-[#E83339]" />
                Admin Portal
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/delivery" className="inline-flex items-center gap-1 hover:text-white transition-colors">
                <Truck className="w-3.5 h-3.5 text-[#E83339]" />
                Delivery Portal
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-[#9E9A9A]">
              <li>
                <Link href="/shop" className="hover:text-white transition-colors">
                  Shop All Tyres
                </Link>
              </li>
              <li>
                <Link href="/tyre-finder" className="hover:text-white transition-colors">
                  Tyre Size Finder
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Sisira Tyre House
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact & Showroom
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Customer Service</h3>
            <ul className="space-y-2.5 text-sm text-[#9E9A9A]">
              <li>
                <Link href="/account" className="hover:text-white transition-colors">
                  My Account & Orders
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link href="/shop?offersOnly=true" className="hover:text-white transition-colors">
                  Special Offers & Discounts
                </Link>
              </li>
              <li>
                <span className="text-[#9E9A9A]">
                  Payments: PayHere · Cash on Delivery · Bank Transfer
                </span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide mb-4">Contact Details</h3>
            <ul className="space-y-3 text-sm text-[#9E9A9A]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E83339] shrink-0 mt-0.5" />
                <span>{content?.businessAddress || 'No. 248 High Level Road, Nugegoda, Colombo'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#E83339] shrink-0 mt-0.5" />
                <span>{content?.businessPhone || '+94 11 285 4321'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#E83339] shrink-0 mt-0.5" />
                <span>{content?.businessEmail || 'sales@sisiratyrehouse.lk'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#E83339] shrink-0 mt-0.5" />
                <span>{content?.openingHours || 'Mon–Sat: 8:30 AM – 6:30 PM'}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="w-full px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9E9A9A]">
            <p>© {new Date().getFullYear()} Sisira Tyre House. All rights reserved.</p>
            <p>All prices listed in Sri Lankan Rupees (LKR).</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
