'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { listProducts } from '@/lib/api';
import { CATEGORIES, type ProductPage } from '@/lib/types';

function ShopInner() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ProductPage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => { setLoading(true); setError('');
    listProducts({
      q: q || undefined, category: category || undefined,
      minPrice: minPrice || undefined, maxPrice: maxPrice || undefined,
      sort, order, page, pageSize: 12,
    }).then((r) => { if (!cancelled) setResult(r); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load products'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [q, category, minPrice, maxPrice, sort, order, page]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPage(1); };

  return (
    <section className="mx-auto max-w-7xl px-5 pt-12">
      <p className="text-xs font-semibold tracking-[0.3em] text-wood uppercase">WAHD Collection</p>
      <h1 className="mt-2 font-display text-5xl font-semibold">Shop Furniture</h1>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Categories">
        <button type="button" onClick={() => resetPage(setCategory)('')} className={`border px-5 py-2.5 text-xs font-bold tracking-[0.16em] uppercase ${category === '' ? 'border-ink bg-ink text-cream' : 'border-line bg-white hover:border-wood'}`}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.value} type="button" onClick={() => resetPage(setCategory)(c.value)} className={`border px-5 py-2.5 text-xs font-bold tracking-[0.16em] uppercase ${category === c.value ? 'border-ink bg-ink text-cream' : 'border-line bg-white hover:border-wood'}`}>{c.label}</button>
        ))}
      </div>

      <form className="mt-6 grid gap-4 border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => e.preventDefault()}>
        <label className="label">Search
          <input value={q} onChange={(e) => resetPage(setQ)(e.target.value)} placeholder="Chair, oak, sofa…" className="input" />
        </label>
        <label className="label">Min price (₹)
          <input type="number" min="0" value={minPrice} onChange={(e) => resetPage(setMinPrice)(e.target.value)} placeholder="0" className="input" />
        </label>
        <label className="label">Max price (₹)
          <input type="number" min="0" value={maxPrice} onChange={(e) => resetPage(setMaxPrice)(e.target.value)} placeholder="60000" className="input" />
        </label>
        <label className="label">Sort by
          <select value={sort} onChange={(e) => resetPage(setSort)(e.target.value)} className="input">
            <option value="createdAt">Newest</option>
            <option value="priceInr">Price</option>
            <option value="name">Name</option>
            <option value="stock">Stock</option>
          </select>
        </label>
        <label className="label">Order
          <select value={order} onChange={(e) => resetPage(setOrder)(e.target.value)} className="input">
            <option value="desc">High to low</option>
            <option value="asc">Low to high</option>
          </select>
        </label>
      </form>

      {error && <p role="alert" className="mt-8 border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-10 text-muted">Loading products…</p>}
      {!loading && result && result.data.length === 0 && (
        <div className="mt-10 border border-line bg-white p-12 text-center">
          <p className="font-display text-2xl">Nothing matches those filters</p>
          <p className="mt-2 text-muted">Try widening the price range or clearing the search.</p>
        </div>
      )}
      {result && result.data.length > 0 && (
        <>
          <p className="mt-8 text-sm text-muted">{result.total} product{result.total === 1 ? '' : 's'} · page {result.page} of {result.totalPages}</p>
          <div className="mt-5 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {result.data.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="mt-10 flex items-center justify-center gap-4">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost disabled:opacity-40">Previous</button>
            <span className="text-sm text-muted">Page {result.page} / {result.totalPages}</span>
            <button type="button" disabled={page >= result.totalPages} onClick={() => setPage(page + 1)} className="btn-ghost disabled:opacity-40">Next</button>
          </div>
        </>
      )}
    </section>
  );
}

export default function ShopPage() {
  return <Suspense fallback={<p className="p-14 text-center text-muted">Loading shop…</p>}><ShopInner /></Suspense>;
}
