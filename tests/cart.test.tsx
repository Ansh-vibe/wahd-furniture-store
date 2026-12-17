import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => { cleanup(); vi.useRealTimers(); });
import { ProductCard } from '@/components/product-card';
import { SessionProvider } from '@/components/session';
import { getApiBaseUrl } from '@/lib/api';
import { cartCount, cartSubtotal, formatInr, type CartItem, type Product } from '@/lib/types';

const product: Product = {
  id: '11111111-1111-4111-8111-111111111111', sku: 'WAHD-CHR-001', name: 'Aria Bentwood Chair',
  category: 'CHAIRS', tagline: 'Steam-bent ash', description: 'A light bentwood dining chair.',
  imageUrl: '/images/hero-chair.jpg', priceInr: '12999.00', compareAtInr: '16999.00', stock: 3,
  material: 'Ash wood', dimensions: '48 × 52 × 82 cm', featured: true, bestSeller: true,
  isActive: true, createdAt: '2026-12-16T00:00:00.000Z', updatedAt: '2026-12-16T00:00:00.000Z',
};

describe('formatInr', () => {
  it('formats with Indian digit grouping', () => {
    expect(formatInr('54999.00')).toBe('₹54,999');
    expect(formatInr(129999)).toBe('₹1,29,999');
  });
});

describe('cart math', () => {
  const items: CartItem[] = [
    { productId: 'a', name: 'Chair', sku: 'A', imageUrl: '/x.jpg', priceInr: '12999.00', stock: 5, quantity: 2 },
    { productId: 'b', name: 'Lamp', sku: 'B', imageUrl: '/y.jpg', priceInr: '3999.00', stock: 5, quantity: 1 },
  ];
  it('computes subtotal and count', () => {
    expect(cartSubtotal(items)).toBe(29997);
    expect(cartCount(items)).toBe(3);
  });
});

describe('getApiBaseUrl', () => {
  it('falls back to localhost in development/test', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:4000');
  });
});

describe('ProductCard', () => {
  it('shows price, sale price and low stock, and adds to cart', () => {
    vi.useFakeTimers();
    localStorage.clear();
    render(<SessionProvider><ProductCard product={product} /></SessionProvider>);
    expect(screen.getByText('Aria Bentwood Chair')).toBeTruthy();
    expect(screen.getByText('₹12,999')).toBeTruthy();
    expect(screen.getByText('₹16,999')).toBeTruthy();
    expect(screen.getByText('Only 3 left')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buy now' }));
    expect(screen.getByRole('button', { name: 'Added to cart ✓' })).toBeTruthy();
    const cart = JSON.parse(localStorage.getItem('wahd-cart') ?? '[]') as CartItem[];
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(1);
  });

  it('disables buying when sold out', () => {
    render(<SessionProvider><ProductCard product={{ ...product, stock: 0 }} /></SessionProvider>);
    expect(screen.getByRole('button', { name: 'Sold out' })).toHaveProperty('disabled', true);
  });
});
