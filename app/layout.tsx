import type { Metadata, Viewport } from 'next';
import { Jost, Playfair_Display } from 'next/font/google';
import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/components/chrome';
import { SessionProvider } from '@/components/session';
import './globals.css';

const jost = Jost({ subsets: ['latin'], variable: '--font-jost', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'WAHD — Furniture for Slow Living', template: '%s | WAHD Furniture' },
  description: 'WAHD minimal furniture store. Chairs, tables, sofas and decor in warm wood and cream tones, with real stock and cash-on-delivery ordering.',
};
export const viewport: Viewport = { themeColor: '#f7f2ea', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${jost.variable} ${playfair.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <SessionProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </SessionProvider>
      </body>
    </html>
  );
}
