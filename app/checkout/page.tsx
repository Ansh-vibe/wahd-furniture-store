'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useSession } from '@/components/session';
import { checkout } from '@/lib/api';
import { cartSubtotal, formatInr, type Order } from '@/lib/types';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, ready, session, clearCart } = useSession();
  const [form, setForm] = useState({ customerName: '', phone: '', address: '', city: '', pincode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);

  if (!ready) return <p className="p-14 text-center text-muted">Loading checkout…</p>;

  if (placed) {
    return (
      <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
        <div className="border border-line bg-white p-10">
          <p className="text-5xl" aria-hidden="true">✓</p>
          <h1 className="mt-4 font-display text-4xl font-semibold">Order placed</h1>
          <p className="mt-3 text-muted">
            Order <span className="font-mono text-sm">{placed.id.slice(0, 8).toUpperCase()}</span> · {formatInr(placed.totalInr)} · Cash on delivery
          </p>
          <p className="mx-auto mt-4 max-w-md leading-7 text-muted">
            Thank you, {placed.customerName}. We will call {placed.phone} to confirm delivery to {placed.city} ({placed.pincode}).
            Please keep {formatInr(placed.totalInr)} ready in cash or UPI.
          </p>
          <ul className="mx-auto mt-7 grid max-w-md gap-2 text-left text-sm">
            {placed.items.map((i) => (
              <li key={i.id} className="flex justify-between border-b border-line pb-2">
                <span>{i.productName} × {i.quantity}</span><span className="font-semibold">{formatInr(i.lineTotalInr)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/orders" className="btn-primary">View my orders</Link>
            <Link href="/shop" className="btn-ghost">Continue shopping</Link>
          </div>
        </div>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
        <h1 className="font-display text-4xl font-semibold">Log in to check out</h1>
        <p className="mt-3 text-muted">Your cart is saved on this device. Log in or create an account to place the order.</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/login?next=/checkout" className="btn-primary">Log in</Link>
          <Link href="/register?next=/checkout" className="btn-ghost">Create account</Link>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
        <h1 className="font-display text-4xl font-semibold">Your cart is empty</h1>
        <Link href="/shop" className="btn-primary mt-7">Shop furniture</Link>
      </section>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const order = await checkout({
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        ...form, paymentMethod: 'COD',
      }, session!.token);
      clearCart();
      setPlaced(order);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order');
    } finally { setBusy(false); }
  }

  const subtotal = cartSubtotal(cart);
  return (
    <section className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-5xl font-semibold">Checkout</h1>
      <p className="mt-3 text-muted">Cash on delivery — no online payment. Prices and stock are confirmed by our server when you place the order.</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={submit} className="border border-line bg-white p-7">
          <h2 className="font-display text-2xl font-semibold">Delivery details</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="label">Full name
              <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="input" autoComplete="name" />
            </label>
            <label className="label">Phone
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" autoComplete="tel" placeholder="98765 43210" />
            </label>
            <label className="label sm:col-span-2">Address
              <textarea required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" rows={3} autoComplete="street-address" placeholder="House no, street, landmark" />
            </label>
            <label className="label">City
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" autoComplete="address-level2" />
            </label>
            <label className="label">Pincode
              <input required pattern="\d{6}" maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="input" autoComplete="postal-code" placeholder="208001" />
            </label>
          </div>
          <div className="mt-6 border border-gold/50 bg-sand/60 p-4 text-sm">
            <span className="font-bold tracking-wider uppercase">Payment: Cash on Delivery</span>
            <p className="mt-1 text-muted">Pay {formatInr(subtotal)} in cash or UPI when your furniture is delivered. No card details are collected.</p>
          </div>
          {error && <p role="alert" className="mt-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="btn-primary mt-7 w-full">
            {busy ? 'Placing order…' : `Place order · ${formatInr(subtotal)} COD`}
          </button>
        </form>
        <aside className="h-fit border border-line bg-white p-7">
          <h2 className="font-display text-2xl font-semibold">Your order</h2>
          <ul className="mt-5 grid gap-4">
            {cart.map((item) => (
              <li key={item.productId} className="flex items-center gap-4">
                <span className="relative h-16 w-14 shrink-0 overflow-hidden bg-sand">
                  <Image src={item.imageUrl} alt={item.name} fill sizes="56px" className="object-cover" />
                </span>
                <div className="flex-1 text-sm">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-muted">Qty {item.quantity} · {formatInr(item.priceInr)} each</p>
                </div>
                <p className="text-sm font-semibold">{formatInr(Number(item.priceInr) * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 grid gap-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatInr(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>Free</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>Total on delivery</dt><dd>{formatInr(subtotal)}</dd></div>
          </dl>
          <Link href="/cart" className="mt-5 block text-center text-xs font-bold tracking-[0.16em] uppercase underline underline-offset-4 hover:text-wood">Edit cart</Link>
        </aside>
      </div>
    </section>
  );
}
