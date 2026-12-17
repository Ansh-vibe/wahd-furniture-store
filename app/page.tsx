'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { ProductCard } from '@/components/product-card';
import { listProducts, subscribeNewsletter } from '@/lib/api';
import { CATEGORIES, formatInr, type Product } from '@/lib/types';
import { useSession } from '@/components/session';

const categoryImages: Record<string, string> = {
  CHAIRS: '/images/chair-1.jpg', TABLES: '/images/dining-1.jpg', SOFAS: '/images/sofa-1.jpg', DECOR: '/images/lamp-1.jpg',
};
const testimonials = [
  { quote: 'The Aria chair changed our dining corner completely. Solid wood, no wobble, and it looks exactly like the photos.', name: 'Priya S.', place: 'Lucknow' },
  { quote: 'Ordered the Sahara sofa on cash on delivery. Delivery team placed it, took the packaging back. Very smooth.', name: 'Rohan M.', place: 'Delhi' },
  { quote: 'Minimal design but not fragile. The side table has survived two years of chai cups and toddler climbs.', name: 'Ananya K.', place: 'Bengaluru' },
];

export default function HomePage() {
  const { addToCart } = useSession();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  useEffect(() => {
    Promise.all([
      listProducts({ featured: 'true', pageSize: 8 }),
      listProducts({ bestSeller: 'true', pageSize: 8 }),
    ]).then(([f, b]) => { setFeatured(f.data); setBestSellers(b.data); })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load products'));
  }, []);

  async function subscribe(e: FormEvent) {
    e.preventDefault(); setNewsletterMsg('');
    try {
      await subscribeNewsletter(email);
      setNewsletterMsg('You are on the list. Welcome to WAHD.');
      setEmail('');
    } catch (err) { setNewsletterMsg(err instanceof Error ? err.message : 'Could not subscribe'); }
  }

  const sideProducts = featured.slice(0, 2);
  const heroProduct = featured[0];

  return (
    <>
      {/* Hero — reference layout: side product cards + big chair welcome panel */}
      <section className="mx-auto grid max-w-7xl gap-6 px-5 pt-10 lg:grid-cols-[300px_1fr]">
        <div className="hidden gap-6 lg:grid">
          {sideProducts.map((p) => (
            <article key={p.id} className="animate-rise border border-line bg-white p-4">
              <div className="flex items-start justify-between">
                <span className="bg-gold px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">New</span>
                <span className="font-semibold">{formatInr(p.priceInr)}</span>
              </div>
              <Link href={`/shop/${p.id}`} className="relative mt-3 block aspect-[4/3] overflow-hidden bg-sand">
                <Image src={p.imageUrl} alt={p.name} fill sizes="300px" className="object-cover" />
              </Link>
              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <Link href={`/shop/${p.id}`} className="font-display text-lg font-semibold hover:text-wood">{p.name}</Link>
                  <p className="text-xs tracking-wider text-muted uppercase">Furniture</p>
                </div>
                <button type="button" disabled={p.stock <= 0} onClick={() => addToCart(p)} className="bg-sand px-3 py-2 text-[11px] font-bold tracking-wider uppercase hover:bg-wood hover:text-white disabled:opacity-40">
                  {p.stock <= 0 ? 'Sold out' : 'Buy now'}
                </button>
              </div>
            </article>
          ))}
          {sideProducts.length === 0 && !error && <p className="text-sm text-muted">Loading products…</p>}
        </div>

        <div className="animate-rise relative overflow-hidden border border-line bg-linen">
          <div className="grid md:grid-cols-2">
            <div className="relative min-h-[340px] md:min-h-[560px]">
              <Image src="/images/hero-chair.jpg" alt="WAHD Aria bentwood chair" fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <p className="text-xs font-semibold tracking-[0.3em] text-muted uppercase">Welcome to our</p>
              <h1 className="mt-2 font-display text-5xl font-bold tracking-wide uppercase sm:text-6xl">Furniture</h1>
              <p className="mt-5 max-w-md leading-7 text-muted">
                Minimal pieces in warm wood and cream tones, made for slow mornings and long dinners.
                Real stock, honest prices and cash on delivery — no surprises at checkout.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/shop" className="btn-ghost">Shop now</Link>
                {heroProduct && (
                  <button type="button" disabled={heroProduct.stock <= 0} onClick={() => addToCart(heroProduct)} className="btn-primary">
                    Buy the {heroProduct.name.split(' ')[0]} · {formatInr(heroProduct.priceInr)}
                  </button>
                )}
              </div>
              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6 text-center">
                <div><dt className="sr-only">Delivery</dt><dd className="font-display text-xl font-semibold">COD</dd><dd className="text-xs tracking-wider text-muted uppercase">Pay on delivery</dd></div>
                <div><dt className="sr-only">Wood</dt><dd className="font-display text-xl font-semibold">Solid</dd><dd className="text-xs tracking-wider text-muted uppercase">Real wood builds</dd></div>
                <div><dt className="sr-only">Returns</dt><dd className="font-display text-xl font-semibold">7-day</dd><dd className="text-xs tracking-wider text-muted uppercase">Easy returns</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="mx-auto mt-8 max-w-7xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>}

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-5 pt-20">
        <h2 className="text-center font-display text-4xl font-semibold">Featured Products</h2>
        <div className="mx-auto mt-3 h-px w-24 bg-wood" />
        {featured.length === 0 && !error
          ? <p className="mt-10 text-center text-muted">Loading featured products…</p>
          : <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">{featured.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>}
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-5 pt-20">
        <h2 className="font-display text-4xl font-semibold">Shop by room &amp; piece</h2>
        <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.value} href={`/shop?category=${c.value}`} className="group relative block aspect-[4/5] overflow-hidden bg-sand">
              <Image src={categoryImages[c.value]} alt={c.label} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-5 pt-14 font-display text-2xl font-semibold text-white">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      <section className="mx-auto max-w-7xl px-5 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl font-semibold">Best Sellers</h2>
          <Link href="/shop" className="text-xs font-bold tracking-[0.18em] uppercase underline underline-offset-4 hover:text-wood">View all furniture</Link>
        </div>
        {bestSellers.length === 0 && !error
          ? <p className="mt-10 text-muted">Loading best sellers…</p>
          : <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">{bestSellers.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>}
      </section>

      {/* Story strip */}
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-5 pt-24 md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden">
          <Image src="/images/decor-1.jpg" alt="WAHD styled living room" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-wood uppercase">The WAHD way</p>
          <h2 className="mt-3 font-display text-4xl font-semibold">Less, but better made.</h2>
          <p className="mt-4 leading-7 text-muted">
            Every WAHD piece starts as a sketch in our Kanpur studio and is built in small batches from
            solid, responsibly sourced wood. We keep the catalogue short so each design earns its place —
            and we show live stock on every product, so what you order is what ships.
          </p>
          <Link href="/shop" className="btn-primary mt-7">Browse the collection</Link>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-5 pt-24">
        <h2 className="text-center font-display text-4xl font-semibold">Homes that chose WAHD</h2>
        <div className="mx-auto mt-3 h-px w-24 bg-wood" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.name} className="border border-line bg-white p-7">
              <div className="text-gold" aria-label="5 star rating">★★★★★</div>
              <blockquote className="mt-4 leading-7 text-muted">“{t.quote}”</blockquote>
              <figcaption className="mt-5 text-sm font-semibold">{t.name} <span className="font-normal text-muted">· {t.place}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-7xl px-5 pt-24">
        <div className="border border-line bg-sand/70 px-6 py-14 text-center">
          <h2 className="font-display text-3xl font-semibold">First look at new batches</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted">One email when a new small batch lands. No spam, unsubscribe anytime.</p>
          <form onSubmit={subscribe} className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="newsletter-email">Email address</label>
            <input id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input mt-0 flex-1" />
            <button type="submit" className="btn-primary">Subscribe</button>
          </form>
          {newsletterMsg && <p role="status" className="mt-4 text-sm font-medium">{newsletterMsg}</p>}
        </div>
      </section>
    </>
  );
}
