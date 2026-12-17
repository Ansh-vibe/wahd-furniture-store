import type { Order, OrderItem, Product, User } from '@prisma/client';
import { getEnv } from '../config/env.js';
import type { CheckoutInput, ProductInput } from '../schemas/schemas.js';
import { AppError, DECOY_HASH, hashPassword, normalizeEmail, prisma, signAccessToken, verifyPassword } from '../utils/core.js';
import { checkCancelRules, checkCartRules, checkStock, lineTotal, mergeCartLines, orderTotal } from './order-rules.js';

export function toUserDto(u: Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt.toISOString() };
}
export function toProductDto(p: Product) {
  return {
    ...p,
    priceInr: p.priceInr.toFixed(2),
    compareAtInr: p.compareAtInr ? p.compareAtInr.toFixed(2) : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
type OrderWithItems = Order & { items: OrderItem[]; user?: Pick<User, 'id' | 'name' | 'email'> };
export function toOrderDto(o: OrderWithItems) {
  return {
    id: o.id, status: o.status, paymentMethod: o.paymentMethod, totalInr: o.totalInr.toFixed(2),
    customerName: o.customerName, phone: o.phone, address: o.address, city: o.city, pincode: o.pincode,
    cancelledAt: o.cancelledAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((i) => ({
      id: i.id, productId: i.productId, productName: i.productName, productSku: i.productSku,
      imageUrl: i.imageUrl, unitPriceInr: i.unitPriceInr.toFixed(2), quantity: i.quantity,
      lineTotalInr: i.lineTotalInr.toFixed(2),
    })),
    ...(o.user ? { user: o.user } : {}),
  };
}

function authResponse(user: User) {
  const env = getEnv();
  return { user: toUserDto(user), accessToken: signAccessToken(user.id, env.JWT_SECRET, env.JWT_EXPIRES_IN) };
}

export async function register(name: string, email: string, password: string) {
  const normalized = normalizeEmail(email);
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  const user = await prisma.user.create({ data: { name: name.trim(), email: normalized, passwordHash: await hashPassword(password) } });
  return authResponse(user);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DECOY_HASH);
  if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  return authResponse(user);
}

export interface ProductSearchParams {
  q?: string; category?: string; minPrice?: number; maxPrice?: number;
  featured?: boolean; bestSeller?: boolean;
  sort: string; order: 'asc' | 'desc'; page: number; pageSize: number;
}

export async function searchProducts(params: ProductSearchParams, includeInactive = false) {
  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(params.category ? { category: params.category as Product['category'] } : {}),
    ...(params.minPrice !== undefined || params.maxPrice !== undefined
      ? { priceInr: { ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}), ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {}) } }
      : {}),
    ...(params.featured !== undefined ? { featured: params.featured } : {}),
    ...(params.bestSeller !== undefined ? { bestSeller: params.bestSeller } : {}),
    ...(params.q ? { OR: [
      { name: { contains: params.q, mode: 'insensitive' as const } },
      { sku: { contains: params.q, mode: 'insensitive' as const } },
      { tagline: { contains: params.q, mode: 'insensitive' as const } },
      { material: { contains: params.q, mode: 'insensitive' as const } },
    ] } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy: { [params.sort]: params.order }, skip: (params.page - 1) * params.pageSize, take: params.pageSize }),
  ]);
  return { data: rows.map(toProductDto), page: params.page, pageSize: params.pageSize, total, totalPages: Math.max(1, Math.ceil(total / params.pageSize)) };
}

export async function getProduct(id: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product || !product.isActive) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  return toProductDto(product);
}

export async function createProduct(input: ProductInput) {
  const clash = await prisma.product.findUnique({ where: { sku: input.sku } });
  if (clash) throw new AppError(409, 'SKU_TAKEN', 'A product with this SKU already exists');
  return toProductDto(await prisma.product.create({ data: input }));
}

export async function updateProduct(id: string, input: ProductInput) {
  const clash = await prisma.product.findFirst({ where: { sku: input.sku, NOT: { id } } });
  if (clash) throw new AppError(409, 'SKU_TAKEN', 'A product with this SKU already exists');
  return toProductDto(await prisma.product.update({ where: { id }, data: input }));
}

export async function deleteProduct(id: string) {
  const count = await prisma.orderItem.count({ where: { productId: id } });
  if (count > 0) throw new AppError(409, 'PRODUCT_HAS_ORDERS', 'This product appears in orders and cannot be deleted. Deactivate it instead.');
  await prisma.product.delete({ where: { id } });
}

export async function checkout(userId: string, input: CheckoutInput) {
  const lines = mergeCartLines(input.items);
  const cartRule = checkCartRules(lines);
  if (!cartRule.ok) throw new AppError(400, cartRule.code, cartRule.message);

  const order = await prisma.$transaction(async (tx) => {
    // Lock every product row in a consistent (sorted id) order first. The stock
    // check and decrement below then cannot interleave with another checkout
    // and oversell, and consistent lock ordering prevents deadlocks.
    const products: Product[] = [];
    for (const line of lines) {
      await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${line.productId}::uuid FOR UPDATE`;
      const product = await tx.product.findUnique({ where: { id: line.productId } });
      if (!product || !product.isActive) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'One of the products in your cart is no longer available');
      const stockRule = checkStock(product.name, product.stock, line.quantity);
      if (!stockRule.ok) throw new AppError(409, stockRule.code, stockRule.message);
      products.push(product);
    }
    // Prices are re-read from the database inside the transaction; any price
    // the client sent is ignored, and the snapshot is stored on the order.
    const pairs = lines.map((line, i) => ({ line, product: products[i] as Product }));
    for (const { line, product } of pairs) {
      await tx.product.update({
        where: { id: product.id },
        data: { stock: { decrement: line.quantity } },
      });
    }
    return tx.order.create({
      data: {
        userId,
        paymentMethod: 'COD',
        totalInr: orderTotal(pairs.map(({ line, product }) => ({ unitPrice: product.priceInr.toFixed(2), quantity: line.quantity }))),
        customerName: input.customerName, phone: input.phone, address: input.address,
        city: input.city, pincode: input.pincode,
        items: {
          create: pairs.map(({ line, product }) => ({
            productId: product.id,
            productName: product.name,
            productSku: product.sku,
            imageUrl: product.imageUrl,
            unitPriceInr: product.priceInr.toFixed(2),
            quantity: line.quantity,
            lineTotalInr: lineTotal(product.priceInr.toFixed(2), line.quantity),
          })),
        },
      },
      include: { items: true },
    });
  });
  return toOrderDto(order);
}

export async function listMyOrders(userId: string) {
  const rows = await prisma.order.findMany({ where: { userId }, include: { items: true }, orderBy: { createdAt: 'desc' } });
  return rows.map(toOrderDto);
}

export async function cancelOrder(input: { userId: string; orderId: string }) {
  const order = await prisma.$transaction(async (tx) => {
    const reference = await tx.order.findUnique({ where: { id: input.orderId }, include: { items: true } });
    if (!reference) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    // Lock products in sorted order (same order as checkout), then re-read the
    // order so a concurrent cancellation is seen and stock is restored once.
    const productIds = [...new Set(reference.items.map((i) => i.productId))].sort();
    for (const productId of productIds) {
      await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${productId}::uuid FOR UPDATE`;
    }
    const current = await tx.order.findUnique({ where: { id: input.orderId }, include: { items: true } });
    if (!current) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    const rule = checkCancelRules({ status: current.status, orderUserId: current.userId, requesterId: input.userId });
    if (!rule.ok) throw new AppError(rule.code === 'NOT_OWNER' ? 403 : 409, rule.code, rule.message);
    for (const item of current.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
    }
    return tx.order.update({
      where: { id: current.id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
      include: { items: true },
    });
  });
  return toOrderDto(order);
}

export async function subscribeNewsletter(email: string) {
  const normalized = normalizeEmail(email);
  const subscriber = await prisma.newsletterSubscriber.upsert({
    where: { email: normalized }, update: {}, create: { email: normalized },
  });
  return { email: subscriber.email, subscribedAt: subscriber.createdAt.toISOString() };
}

export async function listAllOrders(status?: string) {
  const rows = await prisma.order.findMany({
    where: status ? { status: status as Order['status'] } : {},
    include: { items: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' }, take: 200,
  });
  return rows.map(toOrderDto);
}

export async function updateOrderStatus(id: string, status: Order['status']) {
  const current = await prisma.order.findUnique({ where: { id } });
  if (!current) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  if (current.status === 'CANCELLED') throw new AppError(409, 'ALREADY_CANCELLED', 'A cancelled order cannot change status');
  if (status === 'CANCELLED') throw new AppError(400, 'USE_CANCEL_ENDPOINT', 'Cancel the order through the cancellation flow so stock is restored');
  const updated = await prisma.order.update({
    where: { id }, data: { status },
    include: { items: true, user: { select: { id: true, name: true, email: true } } },
  });
  return toOrderDto(updated);
}

export async function lowStockProducts(threshold = 5) {
  const rows = await prisma.product.findMany({
    where: { isActive: true, stock: { lte: threshold } },
    orderBy: { stock: 'asc' }, take: 100,
  });
  return rows.map(toProductDto);
}
