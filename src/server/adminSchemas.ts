import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().trim().min(2).max(140),
  model: z.string().trim().min(1).max(80),
  sku: z.string().trim().min(2).max(40),
  brandId: z.string().trim().min(1),
  categoryId: z.string().trim().min(1),
  description: z.string().trim().min(5).max(1600),
  regularPrice: z.number().positive(),
  discountPrice: z.number().positive().optional().nullable(),
  stock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(1).default(5),
  available: z.boolean().default(true),
  featured: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  imageUrl: z.string().trim().optional(),
  spec: z.object({
    width: z.number().int().min(60).max(450),
    aspectRatio: z.number().int().min(0).max(100),
    rimDiameter: z.number().int().min(8).max(26),
    loadIndex: z.string().trim().min(1).max(20),
    speedRating: z.string().trim().min(1).max(10),
    tyreType: z.enum([
      'Tubeless',
      'Tube Type',
      'Run Flat',
      'All-Terrain',
      'Highway Terrain',
      'Heavy Duty',
    ]),
    vehicleCompatibility: z.string().trim().min(2).max(240),
    seasonality: z.enum(['All-Season', 'Highway', 'All-Terrain', 'Commercial']),
    warrantyMonths: z.number().int().min(0).max(120).default(24),
  }),
});

export const brandSchema = z.object({
  name: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(400),
  visible: z.boolean().default(true),
  featured: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(4).max(300),
  imageUrl: z.string().trim().optional(),
  visible: z.boolean().default(true),
  displayOrder: z.number().int().min(1).default(1),
});

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
