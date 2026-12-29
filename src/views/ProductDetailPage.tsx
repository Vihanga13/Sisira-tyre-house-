'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, ShoppingCart, Star, Truck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatLkr, formatTyreSize, getEffectivePrice } from '../lib/domain';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/ui/SafeImage';
import { ProductCard } from '../components/ui/ProductCard';
import type { Product } from '../types/index';

export function ProductDetailPage({
  initialProduct,
  initialRelated,
}: {
  initialProduct?: Product;
  initialRelated?: Product[];
}) {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : Array.isArray(params?.slug) ? params.slug[0] : undefined;
  const router = useRouter();
  const { addToCart } = useStore();

  const [product, setProduct] = useState<Product | null>(initialProduct ?? null);
  const [related, setRelated] = useState<Product[]>(initialRelated ?? []);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(
    initialProduct && initialProduct.stock > 0 && initialProduct.stock < 2 ? 1 : 2
  );
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    if (initialProduct && (initialProduct.slug === slug || initialProduct.id === slug)) {
      return;
    }
    setLoading(true);
    setError(null);
    setSelectedImage(0);
    setQuantity(2);

    apiRequest<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        if (res.product.stock > 0 && res.product.stock < 2) {
          setQuantity(1);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load product details.'))
      .finally(() => setLoading(false));
  }, [slug, initialProduct]);

  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 aspect-[4/3] bg-[#F4F4F4] animate-pulse" />
        <div className="lg:col-span-6 space-y-4">
          <div className="h-8 bg-[#F4F4F4] w-2/3 animate-pulse" />
          <div className="h-24 bg-[#F4F4F4] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#292929]">Tyre Not Found</h1>
        <p className="mt-2 text-sm text-[#6B6B6B]">{error || 'This product may no longer be available.'}</p>
        <Link
          href="/shop"
          className="mt-6 inline-block px-6 py-3 bg-[#E83339] text-white text-sm font-semibold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const sizeLabel = formatTyreSize(product.spec);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice < product.regularPrice);
  const inStock = product.available && product.stock > 0;

  const handleBuyNow = () => {
    addToCart(product.id, quantity, `${product.name} (${sizeLabel})`);
    router.push('/checkout');
  };

  return (
    <div className="w-full px-4 sm:px-6 py-10">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6B6B] hover:text-[#292929] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Tyre Shop
      </Link>

      {/* Main Contiguous Product Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] bg-[#F4F4F4] border border-[#E5E4E4] overflow-hidden">
            <SafeImage
              src={product.images[selectedImage] || product.images[0]}
              alt={`${product.brandName} ${product.name} ${sizeLabel}`}
              fallbackLabel={sizeLabel}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`w-24 aspect-[4/3] border overflow-hidden ${
                    selectedImage === idx ? 'border-[#E83339] ring-1 ring-[#E83339]' : 'border-[#E5E4E4]'
                  }`}
                >
                  <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6B6B]">
              <span className="font-semibold text-[#E83339] uppercase tracking-wider">
                {product.brandName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-bold text-[#292929]">
              {product.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[#6B6B6B]">
              <span className="font-mono font-semibold text-[#292929] bg-[#F4F4F4] border border-[#E5E4E4] px-2.5 py-0.5 tabular-nums">
                {sizeLabel}
              </span>
              <span>Model: {product.model}</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#292929] font-medium">
                <Star className="w-4 h-4 fill-[#292929]" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>
          </div>

          <div className="py-5 border-y border-[#E5E4E4]">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold text-[#292929] tabular-nums">
                {formatLkr(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="font-mono text-base text-[#9E9A9A] line-through tabular-nums">
                  {formatLkr(product.regularPrice)}
                </span>
              )}
              <span className="text-xs text-[#6B6B6B]">per tyre</span>
            </div>

            <p
              className={`mt-2 text-sm font-medium ${
                inStock ? 'text-[#15803D]' : 'text-[#E83339]'
              }`}
            >
              {inStock
                ? `In Stock — ${product.stock} unit(s) available for dispatch`
                : 'Currently Out of Stock'}
            </p>
          </div>

          <p className="text-sm text-[#292929]/90 leading-relaxed">{product.description}</p>

          {/* Quantity & Actions */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B]">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#E5E4E4]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={!inStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 hover:bg-[#F4F4F4] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-mono font-semibold text-sm tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={!inStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 hover:bg-[#F4F4F4] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="font-mono text-sm font-semibold text-[#292929] tabular-nums">
                Total: {formatLkr(effectivePrice * quantity)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(product.id, quantity, `${product.name} (${sizeLabel})`)}
                className="px-6 py-3.5 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Cart
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className="px-6 py-3.5 bg-[#292929] hover:bg-[#1C1C1C] disabled:bg-[#9E9A9A] text-white text-sm font-semibold transition-colors"
              >
                Buy Now
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E5E4E4] text-xs text-[#6B6B6B]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#E83339] shrink-0" />
              <span>{product.spec.warrantyMonths}-Month Warranty</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#E83339] shrink-0" />
              <span>Islandwide Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E83339] shrink-0" />
              <span>Genuine Verified DOT</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Tyre Specifications Table */}
      <section className="mt-14 pt-10 border-t border-[#E5E4E4]">
        <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-[#292929] mb-6">
          Tyre Specifications
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E4E4]">
          {[
            ['Tyre Size', sizeLabel],
            ['Width', `${product.spec.width} mm`],
            ['Aspect Ratio', product.spec.aspectRatio ? `${product.spec.aspectRatio}%` : 'Standard'],
            ['Rim Diameter', `R${product.spec.rimDiameter} inches`],
            ['Load Index', product.spec.loadIndex],
            ['Speed Rating', product.spec.speedRating],
            ['Tyre Type', product.spec.tyreType],
            ['Brand & Model', `${product.brandName} ${product.model}`],
            ['Vehicle Compatibility', product.spec.vehicleCompatibility],
          ].map(([label, val]) => (
            <div key={label} className="p-4 border-r border-b border-[#E5E4E4] bg-white">
              <p className="text-xs text-[#6B6B6B]">{label}</p>
              <p className="mt-1 text-sm font-semibold text-[#292929] font-mono tabular-nums">
                {val}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews */}
      {product.reviews.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#E5E4E4]">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929] mb-6">
            Customer Reviews
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {product.reviews.map((rev) => (
              <div key={rev.id} className="border border-[#E5E4E4] p-5 bg-white">
                <div className="flex items-center justify-between text-xs text-[#6B6B6B]">
                  <span className="font-semibold text-[#292929]">{rev.authorName}</span>
                  <span>{rev.createdAt.slice(0, 10)}</span>
                </div>
                <p className="mt-2 text-sm text-[#292929]">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Tyres */}
      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E5E4E4]">
          <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-[#292929] mb-6">
            Related Tyres
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
