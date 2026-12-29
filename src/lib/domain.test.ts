import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeliveryCharge,
  calculateOrderTotals,
  filterAndSortProducts,
  formatLkr,
  formatTyreSize,
  getAllowedStatusUpdates,
  isSafeHttpUrl,
  normalizePhone,
} from './domain';
import type { Product } from '../types/index';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    slug: 'bridgestone-turanza-205-55-r16',
    sku: 'BS-2055516',
    name: 'Bridgestone Turanza T005A',
    model: 'Turanza T005A',
    brandId: 'b1',
    brandName: 'Bridgestone',
    categoryId: 'c1',
    categoryName: 'Car Tyres',
    description: 'Quiet touring tyre',
    regularPrice: 36500,
    discountPrice: 33900,
    stock: 16,
    lowStockThreshold: 4,
    available: true,
    featured: true,
    bestSeller: true,
    images: ['/src/assets/images/tyre_car_sedan.jpg'],
    spec: {
      width: 205,
      aspectRatio: 55,
      rimDiameter: 16,
      loadIndex: '91',
      speedRating: 'V',
      tyreType: 'Tubeless',
      vehicleCompatibility: 'Toyota Corolla, Honda Civic',
      seasonality: 'All-Season',
      warrantyMonths: 36,
    },
    rating: 4.9,
    reviewCount: 42,
    reviews: [],
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'p2',
    slug: 'dunlop-grandtrek-265-65-r17',
    sku: 'DL-2656517',
    name: 'Dunlop Grandtrek AT5',
    model: 'Grandtrek AT5',
    brandId: 'b2',
    brandName: 'Dunlop',
    categoryId: 'c2',
    categoryName: 'SUV Tyres',
    description: 'All-terrain SUV tyre',
    regularPrice: 54000,
    stock: 0,
    lowStockThreshold: 4,
    available: false,
    featured: false,
    bestSeller: false,
    images: ['/src/assets/images/tyre_suv.jpg'],
    spec: {
      width: 265,
      aspectRatio: 65,
      rimDiameter: 17,
      loadIndex: '112',
      speedRating: 'T',
      tyreType: 'All-Terrain',
      vehicleCompatibility: 'Toyota Prado, Mitsubishi Montero',
      seasonality: 'All-Terrain',
      warrantyMonths: 36,
    },
    rating: 4.7,
    reviewCount: 18,
    reviews: [],
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
];

test('formatLkr and formatTyreSize produce consistent automotive strings', () => {
  assert.equal(formatLkr(33900), 'LKR 33,900');
  assert.equal(formatTyreSize({ width: 205, aspectRatio: 55, rimDiameter: 16 }), '205/55 R16');
  assert.equal(formatTyreSize({ width: 195, aspectRatio: 0, rimDiameter: 15 }), '195 R15');
});

test('normalizePhone normalizes Sri Lankan mobile formats consistently', () => {
  assert.equal(normalizePhone('+94 77 123 4567'), '0771234567');
  assert.equal(normalizePhone('077-123-4567'), '0771234567');
  assert.equal(normalizePhone('771234567'), '0771234567');
});

test('calculateDeliveryCharge distinguishes Western Province, outstation, and free threshold', () => {
  assert.equal(calculateDeliveryCharge('Colombo', 35000, 75000), 1200);
  assert.equal(calculateDeliveryCharge('Kandy', 35000, 75000), 2200);
  assert.equal(calculateDeliveryCharge('Kandy', 80000, 75000), 0);
});

test('calculateOrderTotals computes server-side totals with promo codes and rejects bad quantities', () => {
  const res = calculateOrderTotals([{ unitPrice: 30000, quantity: 2 }], 'Colombo', 'SISIRA5', 75000);
  assert.equal(res.subtotal, 60000);
  assert.equal(res.discount, 3000);
  assert.equal(res.deliveryFee, 1200);
  assert.equal(res.total, 58200);
  assert.equal(res.appliedPromo, 'SISIRA5');

  assert.throws(() => calculateOrderTotals([{ unitPrice: 10000, quantity: 0 }], 'Colombo'));
  assert.throws(() => calculateOrderTotals([{ unitPrice: -100, quantity: 1 }], 'Colombo'));
});

test('filterAndSortProducts matches exact tyre sizes, search text, offers, and stock', () => {
  const bySize = filterAndSortProducts(sampleProducts, {
    width: 205,
    aspectRatio: 55,
    rimDiameter: 16,
  });
  assert.equal(bySize.length, 1);
  assert.equal(bySize[0].id, 'p1');

  const bySearch = filterAndSortProducts(sampleProducts, { search: 'Prado' });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 'p2');

  const inStockOffers = filterAndSortProducts(sampleProducts, {
    inStockOnly: true,
    offersOnly: true,
  });
  assert.equal(inStockOffers.length, 1);
  assert.equal(inStockOffers[0].id, 'p1');
});

test('getAllowedStatusUpdates restricts transitions by role', () => {
  assert.deepEqual(getAllowedStatusUpdates('ORDER_PLACED', 'CUSTOMER'), []);
  assert.deepEqual(getAllowedStatusUpdates('OUT_FOR_DELIVERY', 'DELIVERY'), [
    'DELIVERED',
    'DELIVERY_FAILED',
  ]);
  assert.ok(getAllowedStatusUpdates('ORDER_PLACED', 'ADMIN').includes('ORDER_CONFIRMED'));
});

test('isSafeHttpUrl rejects javascript and data schemes', () => {
  assert.equal(isSafeHttpUrl('/src/assets/images/tyre.jpg'), true);
  assert.equal(isSafeHttpUrl('https://example.com/tyre.jpg'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<h1>x</h1>'), false);
});
