import { PrismaClient, type ProductCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface SeedProduct {
  sku: string; name: string; category: ProductCategory; tagline: string; description: string;
  imageUrl: string; priceInr: string; compareAtInr: string | null; stock: number;
  material: string; dimensions: string; featured: boolean; bestSeller: boolean;
}

const products: SeedProduct[] = [
  {
    sku: 'WAHD-CHR-001', name: 'Aria Bentwood Chair', category: 'CHAIRS',
    tagline: 'Steam-bent ash with a soft cream seat',
    description: 'A light bentwood dining chair in natural ash with a padded cream seat. Stackable, sturdy and made for long dinners.',
    imageUrl: '/images/hero-chair.jpg', priceInr: '12999.00', compareAtInr: '16999.00', stock: 24,
    material: 'Ash wood, cotton-blend upholstery', dimensions: '48 × 52 × 82 cm', featured: true, bestSeller: true,
  },
  {
    sku: 'WAHD-CHR-002', name: 'Noor Lounge Chair', category: 'CHAIRS',
    tagline: 'Sculpted back, feather-soft cushion',
    description: 'A low lounge chair with a sculpted plywood back and deep cushion, finished in warm oatmeal fabric.',
    imageUrl: '/images/chair-1.jpg', priceInr: '18999.00', compareAtInr: null, stock: 12,
    material: 'Oak veneer, polyester upholstery', dimensions: '70 × 74 × 78 cm', featured: true, bestSeller: false,
  },
  {
    sku: 'WAHD-SOF-001', name: 'Sahara Three-Seater Sofa', category: 'SOFAS',
    tagline: 'Deep seats in washed linen',
    description: 'A three-seater sofa with deep, low seats, removable washed-linen covers and solid beech legs.',
    imageUrl: '/images/sofa-1.jpg', priceInr: '54999.00', compareAtInr: '64999.00', stock: 6,
    material: 'Beech frame, washed linen', dimensions: '210 × 92 × 84 cm', featured: true, bestSeller: true,
  },
  {
    sku: 'WAHD-TBL-001', name: 'Kaya Side Table', category: 'TABLES',
    tagline: 'Round top, honest joinery',
    description: 'A compact round side table in oiled oak — perfect beside a sofa or bed, with a lower shelf for books.',
    imageUrl: '/images/table-1.jpg', priceInr: '7499.00', compareAtInr: '8999.00', stock: 30,
    material: 'Solid oak', dimensions: '45 × 45 × 55 cm', featured: false, bestSeller: true,
  },
  {
    sku: 'WAHD-TBL-002', name: 'Meera Dining Table', category: 'TABLES',
    tagline: 'Seats six, gathers everyone',
    description: 'A six-seater dining table in warm mango wood with softly rounded edges and a matte natural finish.',
    imageUrl: '/images/dining-1.jpg', priceInr: '32999.00', compareAtInr: null, stock: 8,
    material: 'Mango wood', dimensions: '180 × 90 × 76 cm', featured: true, bestSeller: false,
  },
  {
    sku: 'WAHD-TBL-003', name: 'Atlas Writing Desk', category: 'TABLES',
    tagline: 'A calm corner to think in',
    description: 'A writing desk with two soft-close drawers, cable slot and a warm walnut top on powder-coated legs.',
    imageUrl: '/images/desk-1.jpg', priceInr: '21999.00', compareAtInr: '25999.00', stock: 10,
    material: 'Walnut veneer, steel', dimensions: '130 × 65 × 75 cm', featured: false, bestSeller: false,
  },
  {
    sku: 'WAHD-DEC-001', name: 'Lumen Table Lamp', category: 'DECOR',
    tagline: 'Warm light, linen shade',
    description: 'A table lamp with a natural linen shade and brushed-brass stem. Warm 2700K bulb included.',
    imageUrl: '/images/lamp-1.jpg', priceInr: '3999.00', compareAtInr: '4999.00', stock: 40,
    material: 'Linen, brass-plated steel', dimensions: '30 × 30 × 52 cm', featured: false, bestSeller: true,
  },
  {
    sku: 'WAHD-DEC-002', name: 'Terra Open Shelf', category: 'DECOR',
    tagline: 'Display, store, breathe',
    description: 'An open four-tier shelf in light pine for books, ceramics and plants. Wall-anchor kit included.',
    imageUrl: '/images/shelf-1.jpg', priceInr: '15999.00', compareAtInr: null, stock: 4,
    material: 'Pine wood', dimensions: '90 × 35 × 180 cm', featured: true, bestSeller: false,
  },
];

async function main() {
  for (const product of products) {
    await prisma.product.upsert({ where: { sku: product.sku }, update: product, create: product });
  }
  console.log(`[seed] upserted ${products.length} products`);

  // An administrator is created only when ADMIN_EMAIL and ADMIN_PASSWORD are
  // explicitly provided; no default admin credentials exist in code.
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) {
    console.log('[seed] ADMIN_EMAIL/ADMIN_PASSWORD not set; no admin created');
    return;
  }
  if (!email || !password || password.length < 10) {
    throw new Error('Set both ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) to provision an admin.');
  }
  await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN', passwordHash: await bcrypt.hash(password, 12) },
    create: { name: 'WAHD Admin', email, passwordHash: await bcrypt.hash(password, 12), role: 'ADMIN' },
  });
  console.log(`[seed] admin provisioned for ${email}`);
}

main()
  .catch((error) => { console.error(error); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
