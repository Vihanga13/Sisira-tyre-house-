import type { Prisma } from '@prisma/client';
import { filterAndSortProducts, type ProductFilterOptions } from '../lib/domain.ts';
import type { Brand, Category, Product, WebsiteContent } from '../types/index.ts';
import { prisma } from './db.ts';
import { mapBrand, mapCategory, mapProduct, mapWebsiteContent } from './prismaMappers.ts';

export interface PublicBootstrapData {
  categories: Category[];
  brands: Brand[];
  featuredProducts: Product[];
  bestSellers: Product[];
  specialOffers: Product[];
  content: WebsiteContent | null;
  tyreSpecsIndex: {
    widths: number[];
    aspectRatios: number[];
    rimDiameters: number[];
  };
  payHereConfigured: boolean;
}

export async function getPublicBootstrapData(): Promise<PublicBootstrapData> {
  const [categories, brands, activeProducts, specs, settings] = await Promise.all([
    prisma.category.findMany({
      where: { visible: true },
      orderBy: { displayOrder: 'asc' },
    }),
    prisma.brand.findMany({
      where: { visible: true },
    }),
    prisma.product.findMany({
      where: { available: true },
      include: { brand: true, category: true, spec: true, reviews: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.productSpec.findMany({
      select: { width: true, aspectRatio: true, rimDiameter: true },
    }),
    prisma.storeSettings.findUnique({
      where: { id: 'default' },
      include: { testimonials: true },
    }),
  ]);

  const mappedProducts = activeProducts.map(mapProduct);
  const widths = Array.from(new Set(specs.map((s) => s.width))).sort((a, b) => a - b);
  const aspectRatios = Array.from(new Set(specs.map((s) => s.aspectRatio))).sort((a, b) => a - b);
  const rimDiameters = Array.from(new Set(specs.map((s) => s.rimDiameter))).sort((a, b) => a - b);

  return {
    categories: categories.map(mapCategory),
    brands: brands.map(mapBrand),
    featuredProducts: mappedProducts.filter((p) => p.featured).slice(0, 6),
    bestSellers: mappedProducts.filter((p) => p.bestSeller).slice(0, 6),
    specialOffers: mappedProducts
      .filter((p) => p.discountPrice && p.discountPrice < p.regularPrice)
      .slice(0, 6),
    content: settings ? mapWebsiteContent(settings) : null,
    tyreSpecsIndex: { widths, aspectRatios, rimDiameters },
    payHereConfigured: Boolean(
      process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET
    ),
  };
}

export async function getPublicProductsPage(
  filters: ProductFilterOptions & { page?: number; pageSize?: number }
): Promise<{
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));

  const specWhere: Prisma.ProductSpecWhereInput = {};
  if (typeof filters.width === 'number' && filters.width > 0) {
    specWhere.width = filters.width;
  }
  if (typeof filters.aspectRatio === 'number' && filters.aspectRatio > 0) {
    specWhere.aspectRatio = filters.aspectRatio;
  }
  if (typeof filters.rimDiameter === 'number' && filters.rimDiameter > 0) {
    specWhere.rimDiameter = filters.rimDiameter;
  }

  const where: Prisma.ProductWhereInput = {
    ...(filters.brandId ? { brandId: filters.brandId } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.inStockOnly ? { available: true, stock: { gt: 0 } } : {}),
    ...(filters.offersOnly ? { discountPrice: { not: null } } : {}),
    ...(Object.keys(specWhere).length > 0 ? { spec: { is: specWhere } } : {}),
  };

  const dbProducts = await prisma.product.findMany({
    where,
    include: { brand: true, category: true, spec: true, reviews: true },
  });

  const results = filterAndSortProducts(dbProducts.map(mapProduct), filters);
  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const items = results.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getPublicProductBySlug(slug: string): Promise<{
  product: Product;
  related: Product[];
} | null> {
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: { brand: true, category: true, spec: true, reviews: true },
  });

  if (!product) return null;

  const rimDiameter = product.spec?.rimDiameter;
  const relatedDb = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      available: true,
      OR: [
        { categoryId: product.categoryId },
        ...(typeof rimDiameter === 'number' ? [{ spec: { rimDiameter } }] : []),
      ],
    },
    include: { brand: true, category: true, spec: true, reviews: true },
    take: 4,
  });

  return {
    product: mapProduct(product),
    related: relatedDb.map(mapProduct),
  };
}
