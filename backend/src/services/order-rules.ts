export interface CartLine { productId: string; quantity: number }
export type RuleResult = { ok: true } | { ok: false; code: string; message: string };

export const MAX_QTY_PER_LINE = 10;
export const MAX_CART_LINES = 20;

// Duplicate product lines from a client cart are merged before stock checks,
// so splitting one product across lines can never bypass the per-line cap.
export function mergeCartLines(items: CartLine[]): CartLine[] {
  const merged = new Map<string, number>();
  for (const item of items) merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  return [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId.localeCompare(b.productId));
}

export function checkCartRules(items: CartLine[]): RuleResult {
  if (items.length === 0) return { ok: false, code: 'EMPTY_CART', message: 'Your cart is empty' };
  if (items.length > MAX_CART_LINES) return { ok: false, code: 'CART_TOO_LARGE', message: `A cart can contain at most ${MAX_CART_LINES} different products` };
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return { ok: false, code: 'INVALID_QUANTITY', message: 'Quantity must be a whole number of at least 1' };
    }
    if (item.quantity > MAX_QTY_PER_LINE) {
      return { ok: false, code: 'QUANTITY_LIMIT', message: `You can order at most ${MAX_QTY_PER_LINE} of one product` };
    }
  }
  return { ok: true };
}

export function checkStock(productName: string, stock: number, quantity: number): RuleResult {
  if (stock < quantity) {
    return { ok: false, code: 'INSUFFICIENT_STOCK', message: `Only ${stock} left of ${productName}` };
  }
  return { ok: true };
}

export function checkCancelRules(input: { status: string; orderUserId: string; requesterId: string }): RuleResult {
  if (input.orderUserId !== input.requesterId) return { ok: false, code: 'NOT_OWNER', message: 'You can only cancel your own orders' };
  if (input.status === 'CANCELLED') return { ok: false, code: 'ALREADY_CANCELLED', message: 'This order is already cancelled' };
  if (input.status === 'SHIPPED' || input.status === 'DELIVERED') {
    return { ok: false, code: 'ORDER_ALREADY_SHIPPED', message: 'A shipped or delivered order cannot be cancelled online' };
  }
  return { ok: true };
}

// Exact money math in paise; prices arrive as decimal strings from Prisma.
export function toPaise(value: string): number {
  const [rupees, paise = ''] = value.split('.');
  return Number(rupees) * 100 + Number(paise.padEnd(2, '0').slice(0, 2));
}
export function fromPaise(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
}
export function lineTotal(unitPrice: string, quantity: number): string {
  return fromPaise(toPaise(unitPrice) * quantity);
}
export function orderTotal(lines: { unitPrice: string; quantity: number }[]): string {
  return fromPaise(lines.reduce((sum, l) => sum + toPaise(l.unitPrice) * l.quantity, 0));
}
