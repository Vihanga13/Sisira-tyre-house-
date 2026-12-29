'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Star,
  Truck,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ui/ProductCard';
import { SafeImage } from '../components/ui/SafeImage';
import type { PublicBootstrapData } from '../server/storefrontQueries';

const HERO_IMAGE = '/assets/images/hero_tyre_banner_1796804205539.jpg';

export function HomePage({ initialBootstrap }: { initialBootstrap?: PublicBootstrapData }) {
  const {
    bootstrap: clientBootstrap,
    loadingBootstrap: clientLoading,
    bootstrapError,
    refreshBootstrap,
  } = useStore();
  const bootstrap = clientBootstrap ?? initialBootstrap ?? null;
  const loadingBootstrap = bootstrap ? false : clientLoading;
  const router = useRouter();

  const [activeCollection, setActiveCollection] = useState<'featured' | 'bestsellers' | 'offers'>(
    'featured'
  );
  const [finderWidth, setFinderWidth] = useState('');
  const [finderAspect, setFinderAspect] = useState('');
  const [finderRim, setFinderRim] = useState('');

  const handleQuickFinder = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (finderWidth) params.set('width', finderWidth);
    if (finderAspect) params.set('aspectRatio', finderAspect);
    if (finderRim) params.set('rimDiameter', finderRim);
    router.push(`/tyre-finder${params.toString() ? `?${params.toString()}` : ''}`);
  };

  if (bootstrapError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#292929]">Unable to load store catalogue</h1>
        <p className="mt-2 text-sm text-[#6B6B6B]">{bootstrapError}</p>
        <button
          type="button"
          onClick={() => void refreshBootstrap()}
          className="mt-6 px-5 py-2.5 bg-[#E83339] text-white text-sm font-semibold hover:bg-[#C82329]"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const content = bootstrap?.content;
  const categories = bootstrap?.categories ?? [];
  const brands = bootstrap?.brands ?? [];
  const specs = bootstrap?.tyreSpecsIndex;

  const displayedProducts =
    activeCollection === 'bestsellers'
      ? bootstrap?.bestSellers ?? []
      : activeCollection === 'offers'
        ? bootstrap?.specialOffers ?? []
        : bootstrap?.featuredProducts ?? [];

  const whatsappDigits = (content?.whatsappNumber || '94770000000').replace(/\D/g, '');

  return (
    <div>
      {/* 1. Dramatic Automotive Hero Section */}
      <section className="relative bg-[#1C1C1C] text-white overflow-hidden">
        <div className="w-full px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 relative z-10">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#E83339]">
              Sisira Tyre House · Genuine Tyres & Islandwide Delivery
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.04] tracking-tight text-white">
              {content?.heroHeadline || 'Find the Perfect Tyres for Every Journey.'}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#E5E4E4]/90 max-w-xl leading-relaxed">
              {content?.heroSubheadline ||
                'Discover quality tyres, trusted brands, and reliable service at Sisira Tyre House. Shop online and get your tyres delivered to your doorstep.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/shop"
                className="px-6 py-3.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Shop Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tyre-finder"
                className="px-6 py-3.5 bg-transparent hover:bg-white/10 text-white border border-white/35 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                Find Your Tyres
              </Link>
            </div>

            <div className="mt-9 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-xs sm:text-sm">
              <div>
                <p className="font-mono font-semibold text-white tabular-nums">6+ Global Brands</p>
                <p className="text-[#9E9A9A] mt-0.5">Manufacturer warranty</p>
              </div>
              <div>
                <p className="font-mono font-semibold text-white tabular-nums">26 Districts</p>
                <p className="text-[#9E9A9A] mt-0.5">Doorstep delivery</p>
              </div>
              <div>
                <p className="font-mono font-semibold text-white tabular-nums">Live Tracking</p>
                <p className="text-[#9E9A9A] mt-0.5">Order to doorstep</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] bg-[#141414] overflow-hidden border border-white/10">
              <SafeImage
                src={HERO_IMAGE}
                alt="High-performance automotive tyre on charcoal alloy wheel"
                loading="eager"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#1C1C1C]/40 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Integrated Quick Tyre Size Finder Strip */}
        <div className="bg-[#292929] border-t border-white/10">
          <form
            onSubmit={handleQuickFinder}
            className="w-full px-4 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div className="lg:col-span-3">
              <p className="text-xs font-semibold text-[#E83339] uppercase tracking-wider">
                Quick Tyre Finder
              </p>
              <p className="text-sm text-[#E5E4E4] mt-0.5">
                Match by sidewall size (e.g. 205 / 55 R16)
              </p>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="quick-width" className="block text-xs text-[#9E9A9A] mb-1">
                Width (mm)
              </label>
              <select
                id="quick-width"
                value={finderWidth}
                onChange={(e) => setFinderWidth(e.target.value)}
                className="w-full bg-[#1C1C1C] text-white text-sm px-3 py-2.5 border border-white/15 focus:outline-none focus:border-[#E83339]"
              >
                <option value="">Any Width</option>
                {(specs?.widths ?? [185, 195, 205, 215, 225, 235, 265]).map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="quick-aspect" className="block text-xs text-[#9E9A9A] mb-1">
                Aspect Ratio
              </label>
              <select
                id="quick-aspect"
                value={finderAspect}
                onChange={(e) => setFinderAspect(e.target.value)}
                className="w-full bg-[#1C1C1C] text-white text-sm px-3 py-2.5 border border-white/15 focus:outline-none focus:border-[#E83339]"
              >
                <option value="">Any Profile</option>
                {(specs?.aspectRatios ?? [45, 55, 60, 65, 70, 80, 90]).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="quick-rim" className="block text-xs text-[#9E9A9A] mb-1">
                Rim Diameter
              </label>
              <select
                id="quick-rim"
                value={finderRim}
                onChange={(e) => setFinderRim(e.target.value)}
                className="w-full bg-[#1C1C1C] text-white text-sm px-3 py-2.5 border border-white/15 focus:outline-none focus:border-[#E83339]"
              >
                <option value="">Any Rim</option>
                {(specs?.rimDiameters ?? [8, 15, 16, 17, 18, 22]).map((r) => (
                  <option key={r} value={r}>
                    R{r}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <button
                type="submit"
                className="w-full px-5 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Search Matching Tyres
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Shop by Tyre Category */}
      <section className="w-full px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Vehicle Categories
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-[#292929]">
              Shop by Tyre Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-[#292929] hover:text-[#E83339] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Browse full catalogue
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingBootstrap ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-52 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?categoryId=${encodeURIComponent(cat.id)}`}
                className="group bg-white border border-[#E5E4E4] hover:border-[#292929] transition-colors flex flex-col overflow-hidden"
              >
                <div className="aspect-[16/10] bg-[#F4F4F4] overflow-hidden">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#292929] group-hover:text-[#E83339] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#6B6B6B] line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                  <span className="mt-3 text-xs font-semibold text-[#292929] inline-flex items-center gap-1">
                    Explore tyres <ArrowRight className="w-3.5 h-3.5 text-[#E83339]" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Popular Tyre Brands Strip */}
      <section className="bg-[#F7F7F7] border-y border-[#E5E4E4]">
        <div className="w-full px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-[#292929]">
              Popular Tyre Brands
            </h2>
            <p className="text-sm text-[#6B6B6B]">
              100% authentic stock with manufacturer warranty coverage
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/shop?brandId=${encodeURIComponent(brand.id)}`}
                className="bg-white border border-[#E5E4E4] hover:border-[#E83339] px-4 py-5 text-center transition-colors group"
              >
                <p className="font-[family-name:var(--font-display)] text-xl font-bold tracking-wider uppercase text-[#292929] group-hover:text-[#E83339] transition-colors">
                  {brand.name}
                </p>
                <p className="mt-1 text-xs text-[#6B6B6B]">{brand.country}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4, 5, 6. Featured, Best-Selling & Special Offers Showcase */}
      <section className="w-full px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Curated Tyre Selection
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-[#292929]">
              {activeCollection === 'featured'
                ? 'Featured Tyres'
                : activeCollection === 'bestsellers'
                  ? 'Best-Selling Tyres'
                  : 'Special Offers & Discounts'}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Product collections"
            className="inline-flex bg-[#F4F4F4] p-1 border border-[#E5E4E4] self-start"
          >
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'offers', label: 'Special Offers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeCollection === tab.id}
                onClick={() => setActiveCollection(tab.id)}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeCollection === tab.id
                    ? 'bg-[#292929] text-white'
                    : 'text-[#6B6B6B] hover:text-[#292929]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadingBootstrap ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-96 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#292929] hover:bg-[#1C1C1C] text-white text-sm font-semibold transition-colors"
          >
            View All Tyres in Shop
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 7. Tyre Finder Promotional Banner */}
      <section className="bg-[#292929] text-white">
        <div className="w-full px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Precision Size Matching
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold">
              Not Sure Which Tyre Fits Your Vehicle?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#E5E4E4]/85 max-w-2xl leading-relaxed">
              Enter the three numbers printed on your current tyre sidewall (Width / Aspect Ratio /
              Rim Diameter) in our Tyre Finder to compare verified compatible tyres in stock right
              now.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <Link
              href="/tyre-finder"
              className="px-6 py-3.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              Launch Tyre Finder
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/track-order"
              className="px-5 py-3.5 border border-white/30 hover:bg-white/10 text-white text-sm font-semibold whitespace-nowrap transition-colors"
            >
              Track an Order
            </Link>
          </div>
        </div>
      </section>

      {/* 8 & 9. Why Choose Sisira Tyre House & Delivery Info */}
      <section className="w-full px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Our Service Promise
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-[#292929]">
            Why Choose Sisira Tyre House
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'Genuine Stock Guarantee',
              body: 'Every tyre is sourced from authorized distributors with clear DOT dates and manufacturer warranty.',
            },
            {
              icon: Truck,
              title: 'Islandwide Doorstep Delivery',
              body: `Fast Western Province & outstation delivery. Free shipping on orders over LKR ${(
                content?.freeDeliveryThreshold ?? 75000
              ).toLocaleString('en-LK')}.`,
            },
            {
              icon: CheckCircle2,
              title: 'Live Order Tracking',
              body: 'Follow every stage from store confirmation and dispatch to rider delivery without calling in.',
            },
            {
              icon: Wrench,
              title: 'Flexible Payment Options',
              body: 'Pay online via PayHere, settle via Bank Transfer, or choose Cash on Delivery at your doorstep.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="border border-[#E5E4E4] bg-white p-6">
                <Icon className="w-6 h-6 text-[#E83339]" />
                <h3 className="mt-4 text-base font-bold text-[#292929]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#6B6B6B] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. Customer Testimonials */}
      {content?.testimonials && content.testimonials.length > 0 && (
        <section className="bg-[#F7F7F7] border-y border-[#E5E4E4]">
          <div className="w-full px-4 sm:px-6 py-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Verified Motorists
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-[#292929] mb-8">
              What Our Customers Say
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {content.testimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="bg-white border border-[#E5E4E4] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[#E83339]">
                      {Array.from({ length: item.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-[#E83339]" />
                      ))}
                    </div>
                    <p className="mt-4 text-sm text-[#292929] leading-relaxed">“{item.quote}”</p>
                  </div>
                  <footer className="mt-6 pt-4 border-t border-[#E5E4E4] text-xs">
                    <p className="font-semibold text-[#292929]">{item.authorName}</p>
                    <p className="text-[#6B6B6B] mt-0.5">
                      {item.role} · {item.vehicle}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Contact & Location Callout */}
      <section className="w-full px-4 sm:px-6 pt-16">
        <div className="border border-[#E5E4E4] bg-white p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Speak With Our Tyre Specialists
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
              Need Help Selecting Tyres or Fleet Pricing?
            </h2>
            <p className="text-sm text-[#6B6B6B] leading-relaxed max-w-xl">
              Reach out via our contact form or message us directly on WhatsApp for sizing advice,
              bulk fleet quotes, or delivery scheduling.
            </p>
            <div className="pt-2 flex flex-wrap gap-6 text-xs text-[#292929]">
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#E83339]" />
                {content?.businessAddress}
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#E83339]" />
                {content?.businessPhone}
              </span>
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <Link
              href="/contact"
              className="px-6 py-3 bg-[#292929] hover:bg-[#1C1C1C] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Contact & Location
            </Link>
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                'Hello Sisira Tyre House, I would like assistance choosing tyres.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Enquiry
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
