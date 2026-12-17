'use client';
import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { UNAUTHORIZED_EVENT } from '@/lib/api';
import type { AuthResponse, CartItem, Product, SessionUser } from '@/lib/types';

interface Session { user: SessionUser; token: string }
interface StoreContextValue {
  session: Session | null; ready: boolean;
  signIn: (auth: AuthResponse) => void; signOut: () => void;
  cart: CartItem[]; addToCart: (product: Product, quantity?: number) => void;
  setCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void; clearCart: () => void;
}
const StoreContext = createContext<StoreContextValue>({
  session: null, ready: false, signIn: () => {}, signOut: () => {},
  cart: [], addToCart: () => {}, setCartQuantity: () => {}, removeFromCart: () => {}, clearCart: () => {},
});
const SESSION_KEY = 'wahd-session';
const CART_KEY = 'wahd-cart';
const CHANGE_EVENT = 'wahd:store';

function readJson<T>(key: string): T | null {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; }
}
let cachedSessionRaw: string | null | undefined;
let cachedSession: Session | null = null;
let cachedCartRaw: string | null | undefined;
let cachedCart: CartItem[] = [];
const EMPTY_CART: CartItem[] = [];

function getSessionSnapshot(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw !== cachedSessionRaw) { cachedSessionRaw = raw; cachedSession = readJson<Session>(SESSION_KEY); }
  return cachedSession;
}
function getCartSnapshot(): CartItem[] {
  const raw = localStorage.getItem(CART_KEY);
  if (raw !== cachedCartRaw) { cachedCartRaw = raw; cachedCart = readJson<CartItem[]>(CART_KEY) ?? EMPTY_CART; }
  return cachedCart;
}
function subscribe(onChange: () => void) {
  const onUnauthorized = () => { localStorage.removeItem(SESSION_KEY); onChange(); };
  window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function writeCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSessionSnapshot, () => null);
  const cart = useSyncExternalStore(subscribe, getCartSnapshot, () => EMPTY_CART);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);

  const signIn = useCallback((auth: AuthResponse) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user: auth.user, token: auth.accessToken }));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const signOut = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const addToCart = useCallback((product: Product, quantity = 1) => {
    const current = readJson<CartItem[]>(CART_KEY) ?? [];
    const existing = current.find((i) => i.productId === product.id);
    const next = existing
      ? current.map((i) => i.productId === product.id
        ? { ...i, quantity: Math.min(i.quantity + quantity, 10, product.stock), priceInr: product.priceInr, stock: product.stock }
        : i)
      : [...current, {
        productId: product.id, name: product.name, sku: product.sku, imageUrl: product.imageUrl,
        priceInr: product.priceInr, stock: product.stock, quantity: Math.min(quantity, 10, product.stock),
      }];
    writeCart(next.filter((i) => i.quantity > 0));
  }, []);
  const setCartQuantity = useCallback((productId: string, quantity: number) => {
    const current = readJson<CartItem[]>(CART_KEY) ?? [];
    writeCart(current
      .map((i) => i.productId === productId ? { ...i, quantity: Math.min(quantity, 10, i.stock) } : i)
      .filter((i) => i.quantity > 0));
  }, []);
  const removeFromCart = useCallback((productId: string) => {
    writeCart((readJson<CartItem[]>(CART_KEY) ?? []).filter((i) => i.productId !== productId));
  }, []);
  const clearCart = useCallback(() => writeCart([]), []);

  return (
    <StoreContext.Provider value={{ session, ready, signIn, signOut, cart, addToCart, setCartQuantity, removeFromCart, clearCart }}>
      {children}
    </StoreContext.Provider>
  );
}
export const useSession = () => useContext(StoreContext);
