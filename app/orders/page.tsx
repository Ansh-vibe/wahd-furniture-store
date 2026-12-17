'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSession } from '@/components/session';
import { cancelOrder, listMyOrders } from '@/lib/api';
import { formatInr, type Order } from '@/lib/types';

const statusStyles: Record<Order['status'], string> = {
  PLACED: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-blue-100 text-blue-900',
  SHIPPED: 'bg-violet-100 text-violet-900',
  DELIVERED: 'bg-green-100 text-green-900',
  CANCELLED: 'bg-red-100 text-red-900',
};

export default function OrdersPage() {
  const { session, ready } = useSession();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (!ready || !session) return;
    listMyOrders(session.token)
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load orders'));
  }, [ready, session]);

  if (!ready) return <p className="p-14 text-center text-muted">Loading…</p>;
  if (!session) return (
    <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-semibold">Log in to see your orders</h1>
      <Link href="/login?next=/orders" className="btn-primary mt-7">Log in</Link>
    </section>
  );

  async function cancel(order: Order) {
    if (!session || !window.confirm(`Cancel order ${order.id.slice(0, 8).toUpperCase()}? Stock will be released.`)) return;
    setBusyId(order.id); setError('');
    try {
      const updated = await cancelOrder(order.id, session.token);
      setOrders((prev) => prev?.map((o) => (o.id === updated.id ? updated : o)) ?? prev);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not cancel the order'); }
    finally { setBusyId(''); }
  }

  return (
    <section className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-5xl font-semibold">My Orders</h1>
      {error && <p role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {orders === null && !error && <p className="mt-10 text-muted">Loading orders…</p>}
      {orders?.length === 0 && (
        <div className="mt-10 border border-line bg-white p-14 text-center">
          <p className="font-display text-3xl">No orders yet</p>
          <p className="mt-3 text-muted">When you place a cash-on-delivery order, it will appear here.</p>
          <Link href="/shop" className="btn-primary mt-7">Shop furniture</Link>
        </div>
      )}
      <div className="mt-10 grid gap-6">
        {orders?.map((order) => (
          <article key={order.id} className="border border-line bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="font-display text-xl font-semibold">Order {order.id.slice(0, 8).toUpperCase()}</p>
                <p className="text-sm text-muted">
                  {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {order.city} {order.pincode} · Cash on delivery
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 text-xs font-bold tracking-wider uppercase ${statusStyles[order.status]}`}>{order.status}</span>
                <span className="font-display text-2xl font-semibold">{formatInr(order.totalInr)}</span>
              </div>
            </div>
            <ul className="grid gap-4 py-5">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4">
                  <span className="relative h-16 w-14 shrink-0 overflow-hidden bg-sand">
                    <Image src={item.imageUrl} alt={item.productName} fill sizes="56px" className="object-cover" />
                  </span>
                  <div className="flex-1">
                    <Link href={`/shop/${item.productId}`} className="font-semibold hover:text-wood">{item.productName}</Link>
                    <p className="text-sm text-muted">{item.productSku} · Qty {item.quantity} · {formatInr(item.unitPriceInr)} each</p>
                  </div>
                  <p className="font-semibold">{formatInr(item.lineTotalInr)}</p>
                </li>
              ))}
            </ul>
            {(order.status === 'PLACED' || order.status === 'CONFIRMED') && (
              <button type="button" disabled={busyId === order.id} onClick={() => cancel(order)}
                className="border border-red-300 px-5 py-2.5 text-xs font-bold tracking-[0.16em] text-red-700 uppercase hover:bg-red-50 disabled:opacity-50">
                {busyId === order.id ? 'Cancelling…' : 'Cancel order'}
              </button>
            )}
            {order.status === 'CANCELLED' && order.cancelledAt && (
              <p className="text-sm text-muted">Cancelled on {new Date(order.cancelledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}. Stock was released.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
