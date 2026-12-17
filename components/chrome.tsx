'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { cartCount } from '@/lib/types';
import { useSession } from './session';

export function WahdLogo() {
  return (
    <span className="inline-flex flex-col items-center leading-none">
      <svg viewBox="0 0 64 22" className="h-4 w-14 text-gold" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M4 20 L32 3 L60 20" />
        <path d="M16 20 L32 9 L48 20" opacity=".65" />
      </svg>
      <span className="font-display text-2xl font-bold tracking-[0.28em] text-wood-dark">WAHD</span>
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, signOut, cart } = useSession();
  const [open, setOpen] = useState(false);
  const count = cartCount(cart);
  const links = [
    { href: '/', label: 'Home' },
    { href: '/shop', label: 'Shop' },
    { href: '/orders', label: 'My Orders' },
    ...(session?.user.role === 'ADMIN' ? [{ href: '/admin', label: 'Admin' }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-linen/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <button type="button" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)} className="grid gap-1.5 p-2 lg:hidden">
          <span className="block h-0.5 w-6 bg-ink" /><span className="block h-0.5 w-6 bg-ink" /><span className="block h-0.5 w-6 bg-ink" />
        </button>
        <nav className="hidden flex-1 items-center gap-7 lg:flex" aria-label="Primary">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`text-xs font-semibold tracking-[0.18em] uppercase hover:text-wood ${pathname === l.href ? 'text-wood' : ''}`}>{l.label}</Link>
          ))}
        </nav>
        <Link href="/" aria-label="WAHD home" className="shrink-0"><WahdLogo /></Link>
        <div className="flex flex-1 items-center justify-end gap-4">
          <Link href="/shop" aria-label="Search products" className="hidden p-2 hover:text-wood sm:block">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
          <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative p-2 hover:text-wood">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.2L21 8H6" /><circle cx="10" cy="21" r="1" fill="currentColor" /><circle cx="18" cy="21" r="1" fill="currentColor" /></svg>
            {count > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-wood px-1 text-[11px] font-bold text-white">{count}</span>}
          </Link>
          {ready && (session ? (
            <>
              <span className="hidden text-sm text-muted md:block">Hi, {session.user.name.split(' ')[0]}</span>
              <button type="button" onClick={() => { signOut(); router.push('/'); }} className="text-xs font-semibold tracking-[0.18em] uppercase hover:text-wood">Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-xs font-semibold tracking-[0.18em] uppercase hover:text-wood">Log in</Link>
              <Link href="/register" className="hidden bg-ink px-4 py-2 text-xs font-semibold tracking-[0.18em] text-cream uppercase hover:bg-wood-dark sm:block">Sign up</Link>
            </>
          ))}
        </div>
      </div>
      {open && (
        <nav className="grid gap-1 border-t border-line px-5 py-3 lg:hidden" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-2 text-sm font-semibold tracking-wider uppercase">{l.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4">
        <div>
          <WahdLogo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted">Minimal furniture in warm wood and cream tones. Real stock, honest prices, cash on delivery.</p>
        </div>
        <div>
          <h3 className="text-xs font-bold tracking-[0.2em] uppercase">Shop</h3>
          <ul className="mt-4 grid gap-2 text-sm text-muted">
            <li><Link href="/shop?category=CHAIRS" className="hover:text-wood">Chairs</Link></li>
            <li><Link href="/shop?category=TABLES" className="hover:text-wood">Tables</Link></li>
            <li><Link href="/shop?category=SOFAS" className="hover:text-wood">Sofas</Link></li>
            <li><Link href="/shop?category=DECOR" className="hover:text-wood">Decor</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold tracking-[0.2em] uppercase">Account</h3>
          <ul className="mt-4 grid gap-2 text-sm text-muted">
            <li><Link href="/cart" className="hover:text-wood">Cart</Link></li>
            <li><Link href="/orders" className="hover:text-wood">My Orders</Link></li>
            <li><Link href="/login" className="hover:text-wood">Log in</Link></li>
            <li><Link href="/register" className="hover:text-wood">Create account</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold tracking-[0.2em] uppercase">Visit</h3>
          <p className="mt-4 text-sm leading-6 text-muted">WAHD Studio<br />Civil Lines, Kanpur<br />Open Mon–Sat, 10am–8pm</p>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs tracking-wider text-muted uppercase">© {new Date().getFullYear()} WAHD Furniture · Cash on delivery across India</div>
    </footer>
  );
}
