import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-24 text-center">
      <p className="font-display text-7xl font-light text-wood/40">404</p>
      <h1 className="mt-4 font-display text-4xl font-semibold">This room is empty</h1>
      <p className="mt-3 text-muted">The page you are looking for does not exist.</p>
      <Link href="/shop" className="btn-primary mt-8">Browse furniture</Link>
    </section>
  );
}
