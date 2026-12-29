'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ui/ProductCard';
import type { PublicBootstrapData } from '../server/storefrontQueries';
import type { Product } from '../types/index';

interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function ShopPage({
  initialData,
  initialBootstrap,
}: {
  initialData?: ProductListResponse;
  initialBootstrap?: PublicBootstrapData;
}) {
  const { bootstrap: clientBootstrap } = useStore();
  const bootstrap = clientBootstrap ?? initialBootstrap ?? null;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || '/shop';
  const skipFirstFetch = useRef(Boolean(initialData));

  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [brandId, setBrandId] = useState(searchParams?.get('brandId') || '');
  const [categoryId, setCategoryId] = useState(searchParams?.get('categoryId') || '');
  const [width, setWidth] = useState(searchParams?.get('width') || '');
  const [aspectRatio, setAspectRatio] = useState(searchParams?.get('aspectRatio') || '');
  const [rimDiameter, setRimDiameter] = useState(searchParams?.get('rimDiameter') || '');
  const [minPrice, setMinPrice] = useState(searchParams?.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams?.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(searchParams?.get('inStockOnly') === 'true');
  const [offersOnly, setOffersOnly] = useState(searchParams?.get('offersOnly') === 'true');
  const [sortBy, setSortBy] = useState(searchParams?.get('sortBy') || 'popular');
  const [page, setPage] = useState(Number(searchParams?.get('page')) || 1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [data, setData] = useState<ProductListResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (skipFirstFetch.current) {
      skipFirstFetch.current = false;
      return;
    }
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (brandId) params.set('brandId', brandId);
    if (categoryId) params.set('categoryId', categoryId);
    if (width) params.set('width', width);
    if (aspectRatio) params.set('aspectRatio', aspectRatio);
    if (rimDiameter) params.set('rimDiameter', rimDiameter);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStockOnly) params.set('inStockOnly', 'true');
    if (offersOnly) params.set('offersOnly', 'true');
    if (sortBy) params.set('sortBy', sortBy);
    params.set('page', String(page));
    params.set('pageSize', '9');

    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ''}`, {
      scroll: false,
    });

    setLoading(true);
    setError(null);
    apiRequest<ProductListResponse>(`/api/products?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => setData(res))
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Failed to load products.');
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [
    search,
    brandId,
    categoryId,
    width,
    aspectRatio,
    rimDiameter,
    minPrice,
    maxPrice,
    inStockOnly,
    offersOnly,
    sortBy,
    page,
    router,
    pathname,
  ]);

  const resetFilters = () => {
    setSearch('');
    setBrandId('');
    setCategoryId('');
    setWidth('');
    setAspectRatio('');
    setRimDiameter('');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setOffersOnly(false);
    setSortBy('popular');
    setPage(1);
  };

  const specs = bootstrap?.tyreSpecsIndex;

  return (
    <div className="w-full px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E5E4E4]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Online Tyre Catalogue
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold text-[#292929]">
            Shop Tyres
          </h1>
          <p className="mt-1 text-sm text-[#6B6B6B]">
            Filter by vehicle category, brand, tyre dimensions, and LKR budget.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden px-4 py-2.5 border border-[#E5E4E4] text-sm font-semibold text-[#292929] inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <label htmlFor="shop-sort" className="text-xs font-medium text-[#6B6B6B]">
            Sort by
          </label>
          <select
            id="shop-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="bg-white border border-[#E5E4E4] px-3 py-2 text-sm text-[#292929] focus:outline-none focus:border-[#E83339]"
          >
            <option value="popular">Popular Products</option>
            <option value="bestsellers">Best Sellers</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside
          aria-label="Product filters"
          className={`lg:col-span-3 space-y-6 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}
        >
          <div className="border border-[#E5E4E4] bg-white p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#292929] uppercase tracking-wider">Filters</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#E83339] hover:underline inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div>
              <label htmlFor="shop-search" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Search
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#9E9A9A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="shop-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Size, brand, or vehicle..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-category" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Vehicle Category
              </label>
              <select
                id="filter-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
              >
                <option value="">All Categories</option>
                {(bootstrap?.categories ?? []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-brand" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Brand
              </label>
              <select
                id="filter-brand"
                value={brandId}
                onChange={(e) => {
                  setBrandId(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white focus:outline-none focus:border-[#E83339]"
              >
                <option value="">All Brands</option>
                {(bootstrap?.brands ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="filter-width" className="block text-xs font-semibold text-[#292929] mb-1">
                  Width
                </label>
                <select
                  id="filter-width"
                  value={width}
                  onChange={(e) => {
                    setWidth(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-2 py-2 text-xs border border-[#E5E4E4] bg-white"
                >
                  <option value="">Any</option>
                  {(specs?.widths ?? []).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-aspect" className="block text-xs font-semibold text-[#292929] mb-1">
                  Profile
                </label>
                <select
                  id="filter-aspect"
                  value={aspectRatio}
                  onChange={(e) => {
                    setAspectRatio(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-2 py-2 text-xs border border-[#E5E4E4] bg-white"
                >
                  <option value="">Any</option>
                  {(specs?.aspectRatios ?? []).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-rim" className="block text-xs font-semibold text-[#292929] mb-1">
                  Rim
                </label>
                <select
                  id="filter-rim"
                  value={rimDiameter}
                  onChange={(e) => {
                    setRimDiameter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-2 py-2 text-xs border border-[#E5E4E4] bg-white"
                >
                  <option value="">Any</option>
                  {(specs?.rimDiameters ?? []).map((r) => (
                    <option key={r} value={r}>
                      R{r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#292929] mb-1.5">Price Range (LKR)</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Minimum price in LKR"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-2.5 py-2 text-xs border border-[#E5E4E4] font-mono tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Maximum price in LKR"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-2.5 py-2 text-xs border border-[#E5E4E4] font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E5E4E4]">
              <label className="flex items-center gap-2.5 text-sm text-[#292929] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#E83339] w-4 h-4"
                />
                In Stock Only
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#292929] cursor-pointer">
                <input
                  type="checkbox"
                  checked={offersOnly}
                  onChange={(e) => {
                    setOffersOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#E83339] w-4 h-4"
                />
                Special Offers Only
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4 text-xs text-[#6B6B6B]">
            <span className="tabular-nums">
              {data ? `Showing ${data.items.length} of ${data.total} tyres` : 'Loading tyres...'}
            </span>
          </div>

          {error && (
            <div className="p-6 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929] mb-6">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-96 bg-[#F4F4F4] animate-pulse border border-[#E5E4E4]" />
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {data.totalPages > 1 && (
                <nav
                  aria-label="Catalogue pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 text-xs font-semibold border border-[#E5E4E4] disabled:opacity-40 hover:border-[#292929]"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-xs font-mono text-[#292929] tabular-nums">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                    className="px-4 py-2 text-xs font-semibold border border-[#E5E4E4] disabled:opacity-40 hover:border-[#292929]"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-12 text-center">
              <h2 className="text-lg font-bold text-[#292929]">No matching tyres found</h2>
              <p className="mt-2 text-sm text-[#6B6B6B]">
                Try broadening your size, brand, or price filters to view more tyres in stock.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-5 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
