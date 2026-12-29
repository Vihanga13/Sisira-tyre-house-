'use client';

import Link from 'next/link';
import { ShoppingCart, Star } from 'lucide-react';
import type { Product } from '../../types/index';
import { formatLkr, formatTyreSize, getEffectivePrice } from '../../lib/domain';
import { SafeImage } from './SafeImage';
import { useStore } from '../../context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice < product.regularPrice);
  const savingsPercent = hasDiscount
    ? Math.round(((product.regularPrice - effectivePrice) / product.regularPrice) * 100)
    : 0;
  const inStock = product.available && product.stock > 0;
  const sizeLabel = formatTyreSize(product.spec);

  return (
    <article className="group bg-white border border-[#E5E4E4] flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/shop/${product.slug}`}
        className="relative aspect-[4/3] bg-[#F4F4F4] overflow-hidden block"
      >
        <SafeImage
          src={product.images[0]}
          alt={`${product.brandName} ${product.name} ${sizeLabel}`}
          fallbackLabel={sizeLabel}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {hasDiscount && (
          <span className="absolute top-3 left-3 bg-[#E83339] text-white text-xs font-semibold px-2 py-0.5 tabular-nums">
            Save {savingsPercent}%
          </span>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B6B6B]">
          <span className="font-semibold text-[#292929] truncate">{product.brandName}</span>
          <span className="font-mono font-medium text-[#292929] tabular-nums shrink-0">
            {sizeLabel}
          </span>
        </div>

        <Link
          href={`/shop/${product.slug}`}
          className="mt-1.5 text-base font-semibold text-[#292929] group-hover:text-[#E83339] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#6B6B6B]">
          <span>{product.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#292929] text-[#292929]" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <div className="mt-auto pt-4 border-t border-[#E5E4E4]/70 mt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-base font-bold text-[#292929] tabular-nums">
                {formatLkr(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="ml-2 font-mono text-xs text-[#9E9A9A] line-through tabular-nums">
                  {formatLkr(product.regularPrice)}
                </span>
              )}
            </div>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                inStock
                  ? product.stock <= product.lowStockThreshold
                    ? 'text-[#B45309]'
                    : 'text-[#15803D]'
                  : 'text-[#E83339]'
              }`}
            >
              {inStock
                ? product.stock <= product.lowStockThreshold
                  ? `Only ${product.stock} left`
                  : 'In Stock'
                : 'Out of Stock'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href={`/shop/${product.slug}`}
              className="px-3 py-2 text-xs font-semibold text-center text-[#292929] border border-[#292929]/25 hover:border-[#292929] transition-colors whitespace-nowrap"
            >
              View Details
            </Link>
            <button
              type="button"
              disabled={!inStock}
              onClick={() => addToCart(product.id, 1, `${product.name} (${sizeLabel})`)}
              aria-label={`Add ${product.name} to cart`}
              className="px-3 py-2 text-xs font-semibold text-white bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
