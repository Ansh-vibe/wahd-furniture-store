'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from '@/components/session';
import { cartSubtotal, formatInr } from '@/lib/types';

export default function CartPage() {
  const { cart, ready, setCartQuantity, removeFromCart } = useSession();
  if (!ready) return <p className="p-14 text-center text-muted">Loading cart…</p>;
  const subtotal = cartSubtotal(cart);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-5xl font-semibold">Your Cart</h1>
      {cart.length === 0 ? (
        <div className="mt-10 border border-line bg-white p-14 text-center">
          <p className="font-display text-3xl">Your cart is empty</p>
          <p className="mt-3 text-muted">Beautiful rooms start with one good piece.</p>
          <Link href="/shop" className="btn-primary mt-7">Shop furniture</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="grid gap-4">
            {cart.map((item) => (
              <li key={item.productId} className="flex gap-5 border border-line bg-white p-4">
                <Link href={`/shop/${item.productId}`} className="relative h-28 w-24 shrink-0 overflow-hidden bg-sand">
                  <Image src={item.imageUrl} alt={item.name} fill sizes="96px" className="object-cover" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link href={`/shop/${item.productId}`} className="font-display text-xl font-semibold hover:text-wood">{item.name}</Link>
                      <p className="text-xs tracking-wider text-muted uppercase">{item.sku}</p>
                    </div>
                    <p className="font-semibold">{formatInr(Number(item.priceInr) * item.quantity)}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{formatInr(item.priceInr)} each · {item.stock} in stock</p>
                  <div className="mt-auto flex flex-wrap items-center gap-4 pt-3">
                    <div className="flex items-center border border-line">
                      <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => setCartQuantity(item.productId, item.quantity - 1)} className="px-3 py-1.5 text-lg">−</button>
                      <span className="w-10 text-center text-sm font-semibold" aria-label="Quantity">{item.quantity}</span>
                      <button type="button" aria-label={`Increase ${item.name}`} disabled={item.quantity >= Math.min(10, item.stock)} onClick={() => setCartQuantity(item.productId, item.quantity + 1)} className="px-3 py-1.5 text-lg disabled:opacity-40">+</button>
                    </div>
                    <button type="button" onClick={() => removeFromCart(item.productId)} className="text-xs font-bold tracking-wider text-red-700 uppercase hover:underline">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit border border-line bg-white p-7">
            <h2 className="font-display text-2xl font-semibold">Order summary</h2>
            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{formatInr(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="font-semibold">Free</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-semibold">Total (COD)</dt><dd className="font-bold">{formatInr(subtotal)}</dd></div>
            </dl>
            <p className="mt-4 text-xs leading-5 text-muted">Prices and stock are re-verified on our server at checkout. Pay in cash or UPI when your furniture arrives.</p>
            <Link href="/checkout" className="btn-primary mt-6 w-full">Proceed to checkout</Link>
            <Link href="/shop" className="mt-4 block text-center text-xs font-bold tracking-[0.16em] uppercase underline underline-offset-4 hover:text-wood">Continue shopping</Link>
          </aside>
        </div>
      )}
    </section>
  );
}
