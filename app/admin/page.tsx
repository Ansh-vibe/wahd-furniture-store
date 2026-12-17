'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSession } from '@/components/session';
import {
  createProduct, deleteProduct, listAllOrders, listLowStock, listProducts,
  updateOrderStatus, updateProduct, type ProductInput,
} from '@/lib/api';
import { CATEGORIES, categoryLabel, formatInr, type Order, type OrderStatus, type Product } from '@/lib/types';

const emptyForm: ProductInput = {
  sku: '', name: '', category: 'CHAIRS', tagline: '', description: '', imageUrl: '/images/chair-1.jpg',
  priceInr: '', compareAtInr: null, stock: 0, material: '', dimensions: '',
  featured: false, bestSeller: false, isActive: true,
};
const ORDER_STATUSES: OrderStatus[] = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminPage() {
  const { session, ready } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    const [p, o, l] = await Promise.all([
      listProducts({ pageSize: 50, sort: 'name', order: 'asc' }, true, session.token),
      listAllOrders(session.token),
      listLowStock(session.token),
    ]);
    setProducts(p.data); setOrders(o); setLowStock(l);
  }, [session]);

  useEffect(() => {
    if (!ready || !session || session.user.role !== 'ADMIN') return;
    let live = true;
    Promise.all([
      listProducts({ pageSize: 50, sort: 'name', order: 'asc' }, true, session.token),
      listAllOrders(session.token),
      listLowStock(session.token),
    ]).then(([p, o, l]) => { if (live) { setProducts(p.data); setOrders(o); setLowStock(l); } })
      .catch((err) => { if (live) setError(err instanceof Error ? err.message : 'Could not load admin data'); });
    return () => { live = false; };
  }, [ready, session]);

  if (!ready) return <p className="p-14 text-center text-muted">Loading…</p>;
  if (!session) return (
    <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-semibold">Admin log in required</h1>
      <Link href="/login?next=/admin" className="btn-primary mt-7">Log in</Link>
    </section>
  );
  if (session.user.role !== 'ADMIN') return (
    <section className="mx-auto max-w-3xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-semibold">Access denied</h1>
      <p className="mt-3 text-muted">This console is only for WAHD administrators.</p>
      <Link href="/shop" className="btn-primary mt-7">Back to shop</Link>
    </section>
  );

  async function submitProduct(e: FormEvent) {
    e.preventDefault(); if (!session) return;
    setBusy(true); setError(''); setNotice('');
    const payload: ProductInput = {
      ...form,
      compareAtInr: form.compareAtInr ? String(form.compareAtInr) : null,
      stock: Number(form.stock),
    };
    try {
      if (editingId) { await updateProduct(editingId, payload, session.token); setNotice('Product updated.'); }
      else { await createProduct(payload, session.token); setNotice('Product created.'); }
      setForm(emptyForm); setEditingId(null);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save product'); }
    finally { setBusy(false); }
  }

  function edit(product: Product) {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = product;
    void _id; void _c; void _u;
    setForm(rest); setEditingId(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(product: Product) {
    if (!session || !window.confirm(`Delete ${product.name}?`)) return;
    setError(''); setNotice('');
    try { await deleteProduct(product.id, session.token); setNotice('Product deleted.'); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not delete product'); }
  }

  async function changeStatus(order: Order, status: OrderStatus) {
    if (!session) return;
    setError(''); setNotice('');
    try {
      const updated = await updateOrderStatus(order.id, status, session.token);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setNotice(`Order ${order.id.slice(0, 8).toUpperCase()} marked ${status}.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update order'); }
  }

  const revenue = orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + Number(o.totalInr), 0);
  const openOrders = orders.filter((o) => o.status === 'PLACED' || o.status === 'CONFIRMED').length;

  return (
    <section className="mx-auto max-w-7xl px-5 pt-12">
      <p className="text-xs font-semibold tracking-[0.3em] text-wood uppercase">WAHD Admin</p>
      <h1 className="mt-2 font-display text-5xl font-semibold">Store Console</h1>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Products', value: String(products.length) },
          { label: 'Orders', value: String(orders.length) },
          { label: 'Open orders', value: String(openOrders) },
          { label: 'Order value (excl. cancelled)', value: formatInr(revenue) },
        ].map((card) => (
          <div key={card.label} className="border border-line bg-white p-6">
            <p className="font-display text-3xl font-semibold">{card.value}</p>
            <p className="mt-1 text-xs font-semibold tracking-wider text-muted uppercase">{card.label}</p>
          </div>
        ))}
      </div>

      {error && <p role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-6 border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}

      {lowStock.length > 0 && (
        <div className="mt-8 border border-amber-300 bg-amber-50 p-6">
          <h2 className="font-display text-2xl font-semibold">Low stock (5 or fewer)</h2>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {lowStock.map((p) => (
              <li key={p.id} className="flex justify-between gap-3">
                <span>{p.name} <span className="text-muted">({p.sku})</span></span>
                <strong className={p.stock === 0 ? 'text-red-700' : ''}>{p.stock} left</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={submitProduct} className="mt-10 border border-line bg-white p-7">
        <h2 className="font-display text-3xl font-semibold">{editingId ? 'Edit product' : 'Add product'}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="label">SKU<input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="input" placeholder="WAHD-CHR-010" /></label>
          <label className="label">Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></label>
          <label className="label">Category
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Product['category'] })} className="input">
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className="label">Tagline<input required value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="input" /></label>
          <label className="label">Price (₹)<input required type="number" min="1" step="0.01" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} className="input" /></label>
          <label className="label">Compare-at price (₹, optional)<input type="number" min="1" step="0.01" value={form.compareAtInr ?? ''} onChange={(e) => setForm({ ...form, compareAtInr: e.target.value || null })} className="input" /></label>
          <label className="label">Stock<input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="input" /></label>
          <label className="label">Material<input required value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="input" /></label>
          <label className="label">Dimensions<input required value={form.dimensions} onChange={(e) => setForm({ ...form, dimensions: e.target.value })} className="input" placeholder="50 × 50 × 80 cm" /></label>
          <label className="label">Image path<input required value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input" /></label>
          <label className="label sm:col-span-2">Description<textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={3} /></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-6 text-sm">
          {(['featured', 'bestSeller', 'isActive'] as const).map((key) => (
            <label key={key} className="flex items-center gap-2">
              <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="h-4 w-4 accent-[#a9713f]" />
              {key === 'bestSeller' ? 'Best seller' : key === 'isActive' ? 'Active in shop' : 'Featured'}
            </label>
          ))}
        </div>
        <div className="mt-6 flex gap-3">
          <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : editingId ? 'Save changes' : 'Create product'}</button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="btn-ghost">Cancel edit</button>}
        </div>
      </form>

      <div className="mt-10 overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-line bg-sand/60 text-xs tracking-wider uppercase">
            <tr><th className="p-4">Product</th><th className="p-4">Category</th><th className="p-4">Price</th><th className="p-4">Stock</th><th className="p-4">Flags</th><th className="p-4">Actions</th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="p-4">
                  <span className="flex items-center gap-3">
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden bg-sand"><Image src={p.imageUrl} alt="" fill sizes="40px" className="object-cover" /></span>
                    <span><strong className="block">{p.name}</strong><span className="text-muted">{p.sku}{p.isActive ? '' : ' · inactive'}</span></span>
                  </span>
                </td>
                <td className="p-4">{categoryLabel(p.category)}</td>
                <td className="p-4">{formatInr(p.priceInr)}</td>
                <td className={`p-4 font-semibold ${p.stock <= 5 ? 'text-red-700' : ''}`}>{p.stock}</td>
                <td className="p-4 text-muted">{[p.featured && 'Featured', p.bestSeller && 'Best seller'].filter(Boolean).join(', ') || '—'}</td>
                <td className="p-4">
                  <button type="button" onClick={() => edit(p)} className="mr-3 font-bold text-wood hover:underline">Edit</button>
                  <button type="button" onClick={() => remove(p)} className="font-bold text-red-700 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-14 font-display text-4xl font-semibold">Orders</h2>
      {orders.length === 0 && <p className="mt-4 text-muted">No orders yet.</p>}
      <div className="mt-6 grid gap-4">
        {orders.map((order) => (
          <article key={order.id} className="border border-line bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-display text-xl font-semibold">{order.id.slice(0, 8).toUpperCase()} · {formatInr(order.totalInr)} COD</p>
                <p className="text-sm text-muted">
                  {order.user ? `${order.user.name} (${order.user.email}) · ` : ''}{order.customerName}, {order.city} {order.pincode} · {order.phone}
                </p>
                <p className="mt-1 text-sm text-muted">{order.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}</p>
              </div>
              <label className="label">Status
                <select value={order.status} disabled={order.status === 'CANCELLED'}
                  onChange={(e) => changeStatus(order, e.target.value as OrderStatus)} className="input w-44">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s} disabled={s === 'CANCELLED'}>{s}</option>)}
                </select>
              </label>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
