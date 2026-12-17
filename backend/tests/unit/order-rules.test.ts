import { describe, expect, it } from 'vitest';
import {
  checkCancelRules, checkCartRules, checkStock, fromPaise, lineTotal,
  mergeCartLines, orderTotal, toPaise,
} from '../../src/services/order-rules.js';
import { checkoutSchema, productInputSchema, productSearchSchema } from '../../src/schemas/schemas.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

describe('mergeCartLines', () => {
  it('merges duplicate products and sorts by id for consistent lock order', () => {
    expect(mergeCartLines([
      { productId: B, quantity: 1 },
      { productId: A, quantity: 2 },
      { productId: A, quantity: 3 },
    ])).toEqual([
      { productId: A, quantity: 5 },
      { productId: B, quantity: 1 },
    ]);
  });
});

describe('checkCartRules', () => {
  it('rejects empty cart', () => {
    expect(checkCartRules([])).toMatchObject({ ok: false, code: 'EMPTY_CART' });
  });
  it('rejects quantity above per-line cap after merging', () => {
    const lines = mergeCartLines([{ productId: A, quantity: 6 }, { productId: A, quantity: 6 }]);
    expect(checkCartRules(lines)).toMatchObject({ ok: false, code: 'QUANTITY_LIMIT' });
  });
  it('rejects non-integer and zero quantities', () => {
    expect(checkCartRules([{ productId: A, quantity: 0 }])).toMatchObject({ ok: false, code: 'INVALID_QUANTITY' });
    expect(checkCartRules([{ productId: A, quantity: 1.5 }])).toMatchObject({ ok: false, code: 'INVALID_QUANTITY' });
  });
  it('accepts a normal cart', () => {
    expect(checkCartRules([{ productId: A, quantity: 2 }])).toEqual({ ok: true });
  });
});

describe('checkStock', () => {
  it('allows ordering exactly the remaining stock', () => {
    expect(checkStock('Chair', 3, 3)).toEqual({ ok: true });
  });
  it('rejects ordering more than stock with a clear message', () => {
    expect(checkStock('Chair', 2, 3)).toMatchObject({ ok: false, code: 'INSUFFICIENT_STOCK', message: 'Only 2 left of Chair' });
  });
  it('rejects sold-out products', () => {
    expect(checkStock('Sofa', 0, 1)).toMatchObject({ ok: false, code: 'INSUFFICIENT_STOCK' });
  });
});

describe('checkCancelRules', () => {
  it('allows owner to cancel a placed order', () => {
    expect(checkCancelRules({ status: 'PLACED', orderUserId: 'u1', requesterId: 'u1' })).toEqual({ ok: true });
  });
  it('blocks non-owners', () => {
    expect(checkCancelRules({ status: 'PLACED', orderUserId: 'u1', requesterId: 'u2' })).toMatchObject({ ok: false, code: 'NOT_OWNER' });
  });
  it('blocks double cancellation so stock restores once', () => {
    expect(checkCancelRules({ status: 'CANCELLED', orderUserId: 'u1', requesterId: 'u1' })).toMatchObject({ ok: false, code: 'ALREADY_CANCELLED' });
  });
  it('blocks cancelling shipped/delivered orders', () => {
    expect(checkCancelRules({ status: 'SHIPPED', orderUserId: 'u1', requesterId: 'u1' })).toMatchObject({ ok: false, code: 'ORDER_ALREADY_SHIPPED' });
    expect(checkCancelRules({ status: 'DELIVERED', orderUserId: 'u1', requesterId: 'u1' })).toMatchObject({ ok: false, code: 'ORDER_ALREADY_SHIPPED' });
  });
});

describe('money math', () => {
  it('converts decimal strings to paise exactly', () => {
    expect(toPaise('12999.00')).toBe(1299900);
    expect(toPaise('0.1')).toBe(10);
    expect(toPaise('7499.5')).toBe(749950);
  });
  it('formats paise back to decimal strings', () => {
    expect(fromPaise(1299900)).toBe('12999.00');
    expect(fromPaise(5)).toBe('0.05');
  });
  it('computes line and order totals without float drift', () => {
    expect(lineTotal('3999.00', 3)).toBe('11997.00');
    expect(orderTotal([
      { unitPrice: '12999.00', quantity: 2 },
      { unitPrice: '3999.00', quantity: 1 },
    ])).toBe('29997.00');
  });
});

describe('schemas', () => {
  it('checkout requires COD, valid pincode and items', () => {
    const base = {
      items: [{ productId: A, quantity: 1 }], customerName: 'Ansh V', phone: '9876543210',
      address: '12 MG Road, Civil Lines', city: 'Kanpur', pincode: '208001',
    };
    expect(checkoutSchema.parse(base).paymentMethod).toBe('COD');
    expect(() => checkoutSchema.parse({ ...base, pincode: '2080' })).toThrow();
    expect(() => checkoutSchema.parse({ ...base, items: [] })).toThrow();
    expect(() => checkoutSchema.parse({ ...base, paymentMethod: 'CARD' })).toThrow();
  });
  it('product input validates SKU, price and stock', () => {
    const base = {
      sku: 'WAHD-CHR-009', name: 'Test Chair', category: 'CHAIRS', tagline: 'Nice chair',
      description: 'A very nice test chair for sitting.', imageUrl: '/images/chair-1.jpg',
      priceInr: '9999.00', stock: 5, material: 'Oak', dimensions: '50 × 50 × 80 cm',
    };
    expect(productInputSchema.parse(base).featured).toBe(false);
    expect(() => productInputSchema.parse({ ...base, sku: 'lowercase' })).toThrow();
    expect(() => productInputSchema.parse({ ...base, priceInr: '-5' })).toThrow();
    expect(() => productInputSchema.parse({ ...base, stock: -1 })).toThrow();
  });
  it('search schema coerces filters and caps page size', () => {
    const parsed = productSearchSchema.parse({ category: 'SOFAS', maxPrice: '60000', featured: 'true', pageSize: '50' });
    expect(parsed).toMatchObject({ category: 'SOFAS', maxPrice: 60000, featured: true, pageSize: 50 });
    expect(() => productSearchSchema.parse({ pageSize: '51' })).toThrow();
  });
});
