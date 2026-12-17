import type { AuthResponse, Order, OrderStatus, Product, ProductPage } from './types';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); this.name = 'ApiError'; }
}
export const UNAUTHORIZED_EVENT = 'wahd:unauthorized';

export function getApiBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return process.env.NODE_ENV !== 'production' ? 'http://localhost:4000' : null;
}

export async function apiRequest<T>(path: string, options: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const base = getApiBaseUrl();
  if (!base) throw new ApiError(0, 'API_NOT_CONFIGURED', 'The API is not configured. Set NEXT_PUBLIC_API_URL.');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, { method: options.method ?? 'GET', headers, cache: 'no-store', body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  } catch { throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the store API. Check your connection and try again.'); }
  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const envelope = (payload ?? {}) as { error?: { code?: string; message?: string } };
    if (response.status === 401 && options.token && typeof window !== 'undefined') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(response.status, envelope.error?.code ?? 'HTTP_ERROR', envelope.error?.message ?? `Request failed (${response.status})`);
  }
  return payload as T;
}

export const register = (name: string, email: string, password: string) =>
  apiRequest<AuthResponse>('/api/auth/register', { method: 'POST', body: { name, email, password } });
export const login = (email: string, password: string) =>
  apiRequest<AuthResponse>('/api/auth/login', { method: 'POST', body: { email, password } });

export function listProducts(params: Record<string, string | number | undefined> = {}, admin = false, token?: string): Promise<ProductPage> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
  return apiRequest<ProductPage>(`${admin ? '/api/admin/products' : '/api/products'}${q.toString() ? `?${q}` : ''}`, { token });
}
export async function getProduct(id: string): Promise<Product> {
  return (await apiRequest<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`)).product;
}
export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
export async function createProduct(input: ProductInput, token: string): Promise<Product> {
  return (await apiRequest<{ product: Product }>('/api/products', { method: 'POST', body: input, token })).product;
}
export async function updateProduct(id: string, input: ProductInput, token: string): Promise<Product> {
  return (await apiRequest<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`, { method: 'PUT', body: input, token })).product;
}
export const deleteProduct = (id: string, token: string) => apiRequest<void>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE', token });

export interface CheckoutBody {
  items: { productId: string; quantity: number }[];
  customerName: string; phone: string; address: string; city: string; pincode: string;
  paymentMethod: 'COD';
}
export async function checkout(body: CheckoutBody, token: string): Promise<Order> {
  return (await apiRequest<{ order: Order }>('/api/orders/checkout', { method: 'POST', body, token })).order;
}
export async function listMyOrders(token: string): Promise<Order[]> {
  return (await apiRequest<{ data: Order[] }>('/api/orders/me', { token })).data;
}
export async function cancelOrder(id: string, token: string): Promise<Order> {
  return (await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST', token })).order;
}
export const subscribeNewsletter = (email: string) =>
  apiRequest<{ email: string; subscribedAt: string }>('/api/newsletter', { method: 'POST', body: { email } });

export async function listAllOrders(token: string, status?: string): Promise<Order[]> {
  return (await apiRequest<{ data: Order[] }>(`/api/admin/orders${status ? `?status=${status}` : ''}`, { token })).data;
}
export async function updateOrderStatus(id: string, status: OrderStatus, token: string): Promise<Order> {
  return (await apiRequest<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status }, token })).order;
}
export async function listLowStock(token: string): Promise<Product[]> {
  return (await apiRequest<{ data: Product[] }>('/api/admin/products/low-stock', { token })).data;
}
