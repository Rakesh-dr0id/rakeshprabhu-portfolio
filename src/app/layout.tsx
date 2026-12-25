import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { person } from '@/data/site';
import './globals.css';

/**
 * The launch switch. Search engines stay out until the site is built with SEARCH_ENGINES=on
 * (on Vercel: Settings, Environment Variables, Production, then deploy again).
 */
const findable = process.env.SEARCH_ENGINES === 'on';
/** Vercel fills this in by itself; it makes the link preview's picture a full address. */
const home = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
const picture = { url: '/preview.jpg', width: 1200, height: 630, alt: 'A yellow auto-rickshaw with rockets on its roof, on a road in Tamil Nadu at sunset' };

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title: person.title,
  description: person.description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: '/', siteName: person.name, title: person.title, description: person.share, images: [picture] },
  twitter: { card: 'summary_large_image', title: person.title, description: person.share, images: [picture.url] },
  robots: findable ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: person.room.dark, colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
