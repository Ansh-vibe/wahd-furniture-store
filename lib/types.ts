export type UserRole = 'USER' | 'ADMIN';
export type ProductCategory = 'CHAIRS' | 'TABLES' | 'SOFAS' | 'DECOR';
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'CHAIRS', label: 'Chairs' },
  { value: 'TABLES', label: 'Tables' },
  { value: 'SOFAS', label: 'Sofas' },
  { value: 'DECOR', label: 'Decor' },
];
export const categoryLabel = (c: ProductCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

export interface SessionUser { id: string; name: string; email: string; role: UserRole; createdAt?: string }
export interface AuthResponse { user: SessionUser; accessToken: string }

export interface Product {
  id: string; sku: string; name: string; category: ProductCategory; tagline: string; description: string;
  imageUrl: string; priceInr: string; compareAtInr: string | null; stock: number;
  material: string; dimensions: string; featured: boolean; bestSeller: boolean;
  isActive: boolean; createdAt: string; updatedAt: string;
}
export interface ProductPage { data: Product[]; page: number; pageSize: number; total: number; totalPages: number }

export interface OrderItem {
  id: string; productId: string; productName: string; productSku: string; imageUrl: string;
  unitPriceInr: string; quantity: number; lineTotalInr: string;
}
export interface Order {
  id: string; status: OrderStatus; paymentMethod: string; totalInr: string;
  customerName: string; phone: string; address: string; city: string; pincode: string;
  cancelledAt: string | null; createdAt: string; updatedAt: string;
  items: OrderItem[];
  user?: { id: string; name: string; email: string };
}

export interface CartItem {
  productId: string; name: string; sku: string; imageUrl: string;
  priceInr: string; stock: number; quantity: number;
}

export function formatInr(value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}
export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + Number(i.priceInr) * i.quantity, 0);
}
export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}
