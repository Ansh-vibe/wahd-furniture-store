import { z } from 'zod';

export const CATEGORIES = ['CHAIRS', 'TABLES', 'SOFAS', 'DECOR'] as const;
export const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(100),
});
export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(100) });

const decimalString = z.union([z.string(), z.number()]).transform((v) => String(v))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0, 'Must be a positive amount with up to 2 decimals');

export const productInputSchema = z.object({
  sku: z.string().trim().min(2).max(40).regex(/^[A-Z0-9-]+$/, 'SKU must be uppercase letters, numbers and hyphens'),
  name: z.string().trim().min(2).max(140),
  category: z.enum(CATEGORIES),
  tagline: z.string().trim().min(2).max(200),
  description: z.string().trim().min(10).max(2000),
  imageUrl: z.string().trim().min(1).max(500),
  priceInr: decimalString,
  compareAtInr: decimalString.nullable().optional().default(null),
  stock: z.coerce.number().int().min(0).max(100000),
  material: z.string().trim().min(2).max(120),
  dimensions: z.string().trim().min(2).max(120),
  featured: z.boolean().optional().default(false),
  bestSeller: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const productSearchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  featured: z.enum(['true', 'false']).optional().transform((v) => (v === undefined ? undefined : v === 'true')),
  bestSeller: z.enum(['true', 'false']).optional().transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z.enum(['priceInr', 'name', 'createdAt', 'stock']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const checkoutSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(50),
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[+0-9][0-9\s-]{7,19}$/, 'Enter a valid phone number'),
  address: z.string().trim().min(8).max(300),
  city: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  paymentMethod: z.literal('COD').optional().default('COD'),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const newsletterSchema = z.object({ email: z.string().trim().email().max(254) });
export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const idParamSchema = z.object({ id: z.string().uuid() });
