import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/toaster';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './globals.css';

// Per-request rendering is required for the CSP nonce (see src/proxy.ts) to reach Next's scripts.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'MakeeShop Admin', template: '%s · MakeeShop Admin' },
  description: 'Manage your MakeeShop stores, products and orders.',
  icons: {
    icon: [
      { url: '/brand/favicon.ico', sizes: '48x48' },
      { url: '/brand/icon-32.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
  },
  // The admin is private: the marketing site (the bare domain) is what search engines index.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-slate-900 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
