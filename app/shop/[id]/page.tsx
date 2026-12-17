'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/components/session';
import { getProduct, listProducts } from '@/lib/api';
import { categoryLabel, formatInr, type Product } from '@/lib/types';
import { ProductCard } from '@/components/product-card';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useSession();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getProduct(id)
      .then(async (p) => {
        if (cancelled) return;
        setProduct(p);
        const rel = await listProducts({ category: p.category, pageSize: 5 });
        if (!cancelled) setRelated(rel.data.filter((x) => x.id !== p.id).slice(0, 4));
      })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Product not found'); });
    return () => { cancelled = true; };
  }, [id]);

  if (error) return (
    <section className="mx-auto max-w-3xl px-5 pt-20 text-center">
      <h1 className="font-display text-4xl font-semibold">Product not found</h1>
      <p className="mt-3 text-muted">{error}</p>
      <Link href="/shop" className="btn-primary mt-7">Back to shop</Link>
    </section>
  );
  if (!product) return <p className="p-14 text-center text-muted">Loading product…</p>;

  const soldOut = product.stock <= 0;
  const maxQty = Math.min(10, product.stock);

  return (
    <section className="mx-auto max-w-7xl px-5 pt-10">
      <Link href="/shop" className="text-xs font-bold tracking-[0.18em] uppercase hover:text-wood">← Back to shop</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden border border-line bg-sand">
          <Image src={product.imageUrl} alt={product.name} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
          {product.compareAtInr && <span className="absolute top-4 left-4 bg-gold px-3 py-1 text-xs font-bold tracking-wider text-white uppercase">Sale</span>}
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.28em] text-wood uppercase">{categoryLabel(product.category)} · {product.sku}</p>
          <h1 className="mt-3 font-display text-5xl font-semibold">{product.name}</h1>
          <p className="mt-3 text-lg text-muted">{product.tagline}</p>
          <p className="mt-6">
            <span className="font-display text-4xl font-semibold">{formatInr(product.priceInr)}</span>
            {product.compareAtInr && <span className="ml-3 text-lg text-muted line-through">{formatInr(product.compareAtInr)}</span>}
          </p>
          <p className={`mt-3 text-sm font-semibold ${soldOut ? 'text-red-700' : product.stock <= 5 ? 'text-red-700' : 'text-green-800'}`}>
            {soldOut ? 'Sold out — join the newsletter for the next batch' : product.stock <= 5 ? `Hurry, only ${product.stock} left in stock` : `${product.stock} in stock, ready to ship`}
          </p>
          <p className="mt-6 leading-7 text-muted">{product.description}</p>
          <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-line py-6 text-sm">
            <div><dt className="text-xs font-bold tracking-wider text-muted uppercase">Material</dt><dd className="mt-1">{product.material}</dd></div>
            <div><dt className="text-xs font-bold tracking-wider text-muted uppercase">Dimensions</dt><dd className="mt-1">{product.dimensions}</dd></div>
            <div><dt className="text-xs font-bold tracking-wider text-muted uppercase">Payment</dt><dd className="mt-1">Cash on delivery</dd></div>
            <div><dt className="text-xs font-bold tracking-wider text-muted uppercase">Returns</dt><dd className="mt-1">7-day easy returns</dd></div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center border border-line bg-white">
              <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} className="px-4 py-3 text-lg disabled:opacity-40">−</button>
              <label className="sr-only" htmlFor="quantity">Quantity</label>
              <input id="quantity" type="number" min="1" max={maxQty} value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(maxQty || 1, Number(e.target.value) || 1)))}
                className="w-14 border-x border-line py-3 text-center outline-none" />
              <button type="button" aria-label="Increase quantity" disabled={quantity >= maxQty} onClick={() => setQuantity(quantity + 1)} className="px-4 py-3 text-lg disabled:opacity-40">+</button>
            </div>
            <button type="button" disabled={soldOut} onClick={() => { addToCart(product, quantity); setAdded(true); }} className="btn-ghost">
              {added ? 'Added ✓' : 'Add to cart'}
            </button>
            <button type="button" disabled={soldOut} onClick={() => { addToCart(product, quantity); router.push('/checkout'); }} className="btn-primary">
              Buy now
            </button>
          </div>
          {added && <p role="status" className="mt-4 text-sm font-medium">Added to your cart. <Link href="/cart" className="font-bold text-wood underline">View cart</Link></p>}
        </div>
      </div>

      {related.length > 0 && (
        <div className="pt-20">
          <h2 className="font-display text-4xl font-semibold">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      )}
    </section>
  );
}
