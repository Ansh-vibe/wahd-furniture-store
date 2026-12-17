'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { categoryLabel, formatInr, type Product } from '@/lib/types';
import { useSession } from './session';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useSession();
  const [added, setAdded] = useState(false);
  const soldOut = product.stock <= 0;
  return (
    <article className="card-lift group border border-line bg-white">
      <Link href={`/shop/${product.id}`} className="relative block aspect-[4/5] overflow-hidden bg-sand">
        <Image src={product.imageUrl} alt={product.name} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />
        {product.compareAtInr && !soldOut && (
          <span className="absolute top-3 left-3 bg-gold px-2 py-1 text-[11px] font-bold tracking-wider text-white uppercase">Sale</span>
        )}
        {soldOut && <span className="absolute inset-0 grid place-items-center bg-cream/70 text-sm font-bold tracking-[0.2em] uppercase">Sold out</span>}
      </Link>
      <div className="p-5">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-muted uppercase">{categoryLabel(product.category)}</p>
        <Link href={`/shop/${product.id}`} className="mt-1 block font-display text-xl font-semibold hover:text-wood">{product.name}</Link>
        <p className="mt-1 line-clamp-1 text-sm text-muted">{product.tagline}</p>
        <div className="mt-4 flex items-end justify-between gap-3">
          <p>
            <span className="text-lg font-semibold">{formatInr(product.priceInr)}</span>
            {product.compareAtInr && <span className="ml-2 text-sm text-muted line-through">{formatInr(product.compareAtInr)}</span>}
          </p>
          <p className={`text-xs font-semibold ${product.stock <= 5 && !soldOut ? 'text-red-700' : 'text-muted'}`}>
            {soldOut ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
          </p>
        </div>
        <button
          type="button" disabled={soldOut}
          onClick={() => { addToCart(product); setAdded(true); window.setTimeout(() => setAdded(false), 1600); }}
          className="mt-4 w-full bg-sand py-3 text-xs font-bold tracking-[0.18em] uppercase transition hover:bg-wood hover:text-white disabled:opacity-40"
        >
          {soldOut ? 'Sold out' : added ? 'Added to cart ✓' : 'Buy now'}
        </button>
      </div>
    </article>
  );
}
