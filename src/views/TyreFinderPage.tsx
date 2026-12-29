'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MessageCircle, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ui/ProductCard';
import type { Product } from '../types/index';

export function TyreFinderPage() {
  const { bootstrap } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/tyre-finder';

  const [width, setWidth] = useState(searchParams?.get('width') || '');
  const [aspectRatio, setAspectRatio] = useState(searchParams?.get('aspectRatio') || '');
  const [rimDiameter, setRimDiameter] = useState(searchParams?.get('rimDiameter') || '');
  const [categoryId, setCategoryId] = useState(searchParams?.get('categoryId') || '');
  const [brandId, setBrandId] = useState(searchParams?.get('brandId') || '');

  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = async (paramsObj: {
    width: string;
    aspectRatio: string;
    rimDiameter: string;
    categoryId: string;
    brandId: string;
  }) => {
    setLoading(true);
    setSearched(true);
    const params = new URLSearchParams({ pageSize: '24' });
    if (paramsObj.width) params.set('width', paramsObj.width);
    if (paramsObj.aspectRatio) params.set('aspectRatio', paramsObj.aspectRatio);
    if (paramsObj.rimDiameter) params.set('rimDiameter', paramsObj.rimDiameter);
    if (paramsObj.categoryId) params.set('categoryId', paramsObj.categoryId);
    if (paramsObj.brandId) params.set('brandId', paramsObj.brandId);

    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ''}`, {
      scroll: false,
    });
    try {
      const res = await apiRequest<{ items: Product[] }>(`/api/products?${params.toString()}`);
      setResults(res.items);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch({ width, aspectRatio, rimDiameter, categoryId, brandId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch({ width, aspectRatio, rimDiameter, categoryId, brandId });
  };

  const handleReset = () => {
    setWidth('');
    setAspectRatio('');
    setRimDiameter('');
    setCategoryId('');
    setBrandId('');
    void runSearch({ width: '', aspectRatio: '', rimDiameter: '', categoryId: '', brandId: '' });
  };

  const specs = bootstrap?.tyreSpecsIndex;
  const whatsappDigits = (bootstrap?.content.whatsappNumber || '94770000000').replace(/\D/g, '');
  const requestedSizeString = `${width || 'Any'} / ${aspectRatio || 'Any'} R${rimDiameter || 'Any'}`;

  return (
    <div>
      {/* Dark Charcoal Tyre Finder Header */}
      <section className="bg-[#292929] text-white border-b border-white/10">
        <div className="w-full px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
              Precision Compatibility Tool
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold">
              Tyre Size Finder
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#E5E4E4]/85 max-w-xl leading-relaxed">
              Match tyres directly from our live database using the size code stamped on your
              current tyre sidewall.
            </p>
          </div>

          {/* Visual Sidewall Reading Guide */}
          <div className="lg:col-span-5 bg-[#1C1C1C] border border-white/15 p-5">
            <p className="text-xs text-[#9E9A9A] uppercase tracking-wider mb-3">
              How to read your tyre sidewall
            </p>
            <div className="flex items-center justify-center gap-2 py-3 bg-[#292929] font-mono text-2xl sm:text-3xl font-bold tracking-wider">
              <span className="text-[#E83339]">{width || '205'}</span>
              <span className="text-[#9E9A9A]">/</span>
              <span className="text-white">{aspectRatio || '55'}</span>
              <span className="text-[#9E9A9A] ml-1">R</span>
              <span className="text-[#E83339]">{rimDiameter || '16'}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-[#9E9A9A]">
              <span>Width (mm)</span>
              <span>Aspect Ratio (%)</span>
              <span>Rim Diameter (in)</span>
            </div>
          </div>
        </div>
      </section>

      <div className="w-full px-4 sm:px-6 py-10">
        {/* Interactive Specification Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5E4E4] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
        >
          <div>
            <label htmlFor="tf-width" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Tyre Width
            </label>
            <select
              id="tf-width"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
            >
              <option value="">All Widths</option>
              {(specs?.widths ?? [100, 140, 185, 195, 205, 215, 225, 235, 265, 295]).map((w) => (
                <option key={w} value={w}>
                  {w} mm
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tf-aspect" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Aspect Ratio
            </label>
            <select
              id="tf-aspect"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
            >
              <option value="">All Profiles</option>
              {(specs?.aspectRatios ?? [45, 55, 60, 65, 70, 80, 90]).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tf-rim" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Rim Diameter
            </label>
            <select
              id="tf-rim"
              value={rimDiameter}
              onChange={(e) => setRimDiameter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
            >
              <option value="">All Rims</option>
              {(specs?.rimDiameters ?? [8, 15, 16, 17, 18, 22]).map((r) => (
                <option key={r} value={r}>
                  R{r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tf-category" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Vehicle Category
            </label>
            <select
              id="tf-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
            >
              <option value="">All Vehicles</option>
              {(bootstrap?.categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tf-brand" className="block text-xs font-semibold text-[#292929] mb-1.5">
              Preferred Brand
            </label>
            <select
              id="tf-brand"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
            >
              <option value="">Any Brand</option>
              {(bootstrap?.brands ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              Find Tyres
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset tyre finder selections"
              className="px-3 py-2.5 border border-[#E5E4E4] hover:border-[#292929] text-[#292929]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Results */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              {loading
                ? 'Searching compatible tyres...'
                : `${results.length} Matching Tyre${results.length === 1 ? '' : 's'}`}
            </h2>
            {(width || aspectRatio || rimDiameter) && (
              <span className="font-mono text-xs text-[#6B6B6B] tabular-nums">
                Selection: {requestedSizeString}
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-96 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            searched && (
              <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-10 text-center max-w-2xl mx-auto">
                <h3 className="text-xl font-bold text-[#292929]">
                  No Exact Match Found in Online Stock
                </h3>
                <p className="mt-2 text-sm text-[#6B6B6B] leading-relaxed">
                  We could not find an exact online match for{' '}
                  <span className="font-mono font-semibold text-[#292929]">{requestedSizeString}</span>.
                  Our team can often source special sizes within 24–48 hours — send us a quick
                  WhatsApp enquiry.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                      `Hello Sisira Tyre House, I am looking for tyres sized ${requestedSizeString}. Can you check stock availability?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enquire on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-3 border border-[#292929] text-sm font-semibold text-[#292929] hover:bg-[#292929] hover:text-white transition-colors"
                  >
                    Show All Tyres
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
