'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import { login, register } from '@/lib/api';
import { useSession } from './session';

function AuthFormInner({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const params = useSearchParams();
  const { signIn } = useSession();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (mode === 'register' && form.password !== form.confirm) { setError('Passwords do not match'); return; }
    setBusy(true);
    try {
      const auth = mode === 'register' ? await register(form.name, form.email, form.password) : await login(form.email, form.password);
      signIn(auth);
      router.push(params.get('next') || '/shop');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); }
    finally { setBusy(false); }
  }

  return (
    <section className="mx-auto my-14 grid max-w-5xl overflow-hidden border border-line bg-white md:grid-cols-2">
      <div className="relative hidden min-h-[540px] md:block">
        <Image src="/images/decor-1.jpg" alt="Warm WAHD living room" fill sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <p className="absolute bottom-8 left-8 font-display text-3xl font-semibold text-white">Welcome to our<br />furniture.</p>
      </div>
      <form onSubmit={submit} className="p-8 sm:p-12">
        <h1 className="font-display text-3xl font-semibold">{mode === 'register' ? 'Create account' : 'Welcome back'}</h1>
        <p className="mt-2 text-sm text-muted">{mode === 'register' ? 'Sign up to order and track deliveries.' : 'Log in to check out and see your orders.'}</p>
        <div className="mt-8 grid gap-5">
          {mode === 'register' && (
            <label className="label">Name
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" autoComplete="name" />
            </label>
          )}
          <label className="label">Email
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" autoComplete="email" />
          </label>
          <label className="label">Password
            <input required type="password" minLength={mode === 'register' ? 8 : 1} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
          </label>
          {mode === 'register' && (
            <label className="label">Confirm password
              <input required type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className="input" autoComplete="new-password" />
            </label>
          )}
        </div>
        {error && <p role="alert" className="mt-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn-primary mt-8 w-full">
          {busy ? 'Please wait…' : mode === 'register' ? 'Sign up' : 'Log in'}
        </button>
        <p className="mt-5 text-center text-sm text-muted">
          {mode === 'register'
            ? <>Already have an account? <Link href="/login" className="font-bold text-wood underline">Log in</Link></>
            : <>New here? <Link href="/register" className="font-bold text-wood underline">Sign up</Link></>}
        </p>
      </form>
    </section>
  );
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  return <Suspense fallback={<p className="p-14 text-center text-muted">Loading…</p>}><AuthFormInner mode={mode} /></Suspense>;
}
