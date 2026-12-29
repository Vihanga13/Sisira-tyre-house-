import type { OrderStatus, Product, TyreSpecification, UserRole } from '../types/index.ts';

export const SRI_LANKA_DISTRICTS = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Galle',
  'Matara',
  'Kurunegala',
  'Negombo',
  'Ratnapura',
  'Anuradhapura',
  'Jaffna',
  'Badulla',
  'Nuwara Eliya',
  'Kegalle',
  'Matale',
  'Hambantota',
  'Puttalam',
  'Trincomalee',
  'Batticaloa',
  'Ampara',
  'Polonnaruwa',
  'Monaragala',
  'Vavuniya',
  'Mannar',
  'Kilinochchi',
  'Mullaitivu',
] as const;

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'ORDER_PLACED',
  'ORDER_CONFIRMED',
  'PROCESSING',
  'READY_FOR_DISPATCH',
  'DISPATCHED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  ORDER_PLACED: 'Order Placed',
  ORDER_CONFIRMED: 'Order Confirmed',
  PROCESSING: 'Processing',
  READY_FOR_DISPATCH: 'Ready for Dispatch',
  DISPATCHED: 'Dispatched',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  DELIVERY_FAILED: 'Delivery Failed',
  RETURNED: 'Returned',
};

const WESTERN_PROVINCE_DISTRICTS = new Set(['colombo', 'gampaha', 'kalutara', 'negombo']);

const PROMO_CODES: Record<string, { percent: number; maxDiscount: number }> = {
  SISIRA5: { percent: 5, maxDiscount: 15000 },
  TYRE10: { percent: 10, maxDiscount: 25000 },
};

export function formatLkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `LKR ${safe.toLocaleString('en-LK')}`;
}

export function formatTyreSize(spec: Pick<TyreSpecification, 'width' | 'aspectRatio' | 'rimDiameter'>): string {
  if (spec.aspectRatio <= 0) {
    return `${spec.width} R${spec.rimDiameter}`;
  }
  return `${spec.width}/${spec.aspectRatio} R${spec.rimDiameter}`;
}

export function getEffectivePrice(product: Pick<Product, 'regularPrice' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.regularPrice
  ) {
    return product.discountPrice;
  }
  return product.regularPrice;
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `0${digits}`;
  }
  return digits;
}

export function calculateDeliveryCharge(
  district: string,
  subtotal: number,
  freeDeliveryThreshold = 75000
): number {
  if (subtotal <= 0) return 0;
  if (subtotal >= freeDeliveryThreshold) return 0;
  const key = district.trim().toLowerCase();
  if (!key) return 1500;
  if (WESTERN_PROVINCE_DISTRICTS.has(key)) {
    return 1200;
  }
  return 2200;
}

export function calculateOrderTotals(
  items: Array<{ unitPrice: number; quantity: number }>,
  district: string,
  promoCode?: string,
  freeDeliveryThreshold = 75000
): {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  appliedPromo?: string;
} {
  let subtotal = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('Item quantity must be a positive integer.');
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      throw new Error('Item unit price must be a non-negative number.');
    }
    subtotal += item.unitPrice * item.quantity;
  }

  let discount = 0;
  let appliedPromo: string | undefined;
  const cleanPromo = promoCode?.trim().toUpperCase();
  if (cleanPromo && PROMO_CODES[cleanPromo]) {
    const rule = PROMO_CODES[cleanPromo];
    discount = Math.min(Math.round((subtotal * rule.percent) / 100), rule.maxDiscount);
    appliedPromo = cleanPromo;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee = calculateDeliveryCharge(district, discountedSubtotal, freeDeliveryThreshold);
  const total = discountedSubtotal + deliveryFee;

  return { subtotal, discount, deliveryFee, total, appliedPromo };
}

export interface ProductFilterOptions {
  search?: string;
  brandId?: string;
  categoryId?: string;
  width?: number;
  aspectRatio?: number;
  rimDiameter?: number;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  offersOnly?: boolean;
  sortBy?: 'price_asc' | 'price_desc' | 'newest' | 'popular' | 'bestsellers';
}

export function filterAndSortProducts(
  products: Product[],
  filters: ProductFilterOptions
): Product[] {
  const searchTerm = filters.search?.trim().toLowerCase() || '';

  const filtered = products.filter((p) => {
    if (filters.brandId && p.brandId !== filters.brandId) return false;
    if (filters.categoryId && p.categoryId !== filters.categoryId) return false;
    if (typeof filters.width === 'number' && filters.width > 0 && p.spec.width !== filters.width) {
      return false;
    }
    if (
      typeof filters.aspectRatio === 'number' &&
      filters.aspectRatio > 0 &&
      p.spec.aspectRatio !== filters.aspectRatio
    ) {
      return false;
    }
    if (
      typeof filters.rimDiameter === 'number' &&
      filters.rimDiameter > 0 &&
      p.spec.rimDiameter !== filters.rimDiameter
    ) {
      return false;
    }

    const effective = getEffectivePrice(p);
    if (typeof filters.minPrice === 'number' && effective < filters.minPrice) return false;
    if (typeof filters.maxPrice === 'number' && effective > filters.maxPrice) return false;
    if (filters.inStockOnly && (!p.available || p.stock <= 0)) return false;
    if (filters.offersOnly && !(p.discountPrice && p.discountPrice < p.regularPrice)) return false;

    if (searchTerm) {
      const sizeStr = formatTyreSize(p.spec).toLowerCase();
      const compactSize = `${p.spec.width}/${p.spec.aspectRatio}r${p.spec.rimDiameter}`;
      const haystack = [
        p.name,
        p.model,
        p.brandName,
        p.categoryName,
        p.sku,
        sizeStr,
        compactSize,
        p.spec.vehicleCompatibility,
        p.spec.tyreType,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchTerm)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price_asc':
      sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'bestsellers':
      sorted.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount);
      break;
    case 'popular':
    default:
      sorted.sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount);
      break;
  }

  return sorted;
}

export function getAllowedStatusUpdates(current: OrderStatus, role: UserRole): OrderStatus[] {
  if (role === 'CUSTOMER') return [];
  if (role === 'DELIVERY') {
    const deliveryMap: Partial<Record<OrderStatus, OrderStatus[]>> = {
      READY_FOR_DISPATCH: ['DISPATCHED', 'OUT_FOR_DELIVERY'],
      DISPATCHED: ['OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED'],
      OUT_FOR_DELIVERY: ['DELIVERED', 'DELIVERY_FAILED'],
      DELIVERY_FAILED: ['OUT_FOR_DELIVERY', 'RETURNED'],
    };
    return deliveryMap[current] ?? [];
  }
  return [
    'ORDER_PLACED',
    'ORDER_CONFIRMED',
    'PROCESSING',
    'READY_FOR_DISPATCH',
    'DISPATCHED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'DELIVERY_FAILED',
    'RETURNED',
  ].filter((s) => s !== current) as OrderStatus[];
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
