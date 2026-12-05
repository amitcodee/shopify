import { BRAND, THEME_PREVIEW_PARAM } from '@repo/contracts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { StoreFooter } from '@/components/footer/store-footer';
import { StoreHeader } from '@/components/header/store-header';
import { PlatformSite } from '@/components/platform-landing';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { StoreApps } from '@/components/apps/store-apps';
import { EditorBridge } from '@/components/editor-bridge';
import { ScrollReveal } from '@/components/landing/scroll-reveal';
import { THEME_SCRIPT } from '@/components/landing/theme-script';
import { getCart, getShop, getThemePreview, isEditorPreview, isRootHost } from '@/lib/shop';
import { themeAttributes, themeStyle } from '@/lib/theme';
import { PasswordForm } from './(store)/password/password-form';
import './globals.css';

/** The admin origin, allowed to talk to the theme editor's preview frame. */
const adminOrigin = new URL(process.env.ADMIN_PUBLIC_URL ?? 'http://localhost:3100').origin;

// Per-request rendering is required for the CSP nonce (see src/proxy.ts) to reach Next's scripts.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getShop();
  if (!shop && isRootHost(await requestHost())) {
    const url = siteUrl();
    const path = ((await headers()).get('x-pathname') ?? '/').replace(/\/+$/, '') || '/';
    const verification = {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
        : undefined,
    };
    return {
      metadataBase: new URL(url),
      applicationName: BRAND.name,
      title: {
        default: `${BRAND.name}: ${BRAND.tagline} | Free 7-day trial`,
        template: `%s · ${BRAND.name}`,
      },
      description: BRAND.description,
      keywords: [
        BRAND.name,
        'online store builder India',
        'create online store',
        'ecommerce website builder',
        'free online store templates',
        'sell online India',
        'UPI payments online store',
        'cash on delivery website',
        'GST invoice online store',
        'Shopify alternative India',
      ],
      // Each marketing page is its own canonical URL on the bare domain (never www or a store).
      alternates: { canonical: path, languages: { 'en-IN': path } },
      openGraph: {
        type: 'website',
        siteName: BRAND.name,
        locale: 'en_IN',
        url: path,
        images: [
          { url: '/brand/og', width: 1200, height: 630, alt: `${BRAND.name}: ${BRAND.tagline}` },
        ],
      },
      twitter: { card: 'summary_large_image', images: ['/brand/og'] },
      icons: {
        icon: [
          { url: '/brand/favicon.ico', sizes: '48x48' },
          { url: '/brand/icon-32.png', type: 'image/png', sizes: '32x32' },
          { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
        ],
        apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
      },
      manifest: '/brand/site.webmanifest',
      robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
      category: 'business',
      verification,
    };
  }
  return shop
    ? {
        title: { default: shop.name, template: `%s · ${shop.name}` },
        description: `Shop ${shop.name}`,
        icons: shop.theme.settings.faviconUrl
          ? {
              icon: shop.theme.settings.faviconUrl,
              apple: shop.theme.settings.faviconUrl,
            }
          : undefined,
      }
    : { title: BRAND.name, robots: { index: false } };
}

/** Paths that belong to one shopper and keep working while the store is locked. */
const LOCK_EXEMPT = ['/orders/', '/invoices/', '/checkout/pay/'];

export default async function RootLayout({ children }: { children: ReactNode }) {
  const host = await requestHost();
  const shop = await getShop();

  // No store: pages still render so store-only routes answer 404 (app/(store)/layout.tsx), and
  // not-found.tsx shows the marketing 404 or "Store not found".
  if (!shop) {
    const requestHeaders = await headers();
    const path = requestHeaders.get('x-pathname') ?? '/';
    const platform = isRootHost(host);
    return (
      <html lang="en" suppressHydrationWarning={platform}>
        {platform ? (
          <head>
            <script
              nonce={requestHeaders.get('x-nonce') ?? undefined}
              dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
            />
          </head>
        ) : null}
        <body
          className={`min-h-screen antialiased ${platform ? 'bg-mk-bg text-mk-fg' : 'bg-white text-zinc-900'}`}
        >
          {platform ? <PlatformSite path={path}>{children}</PlatformSite> : children}
        </body>
      </html>
    );
  }

  // Password-protected store: only per-shopper links (order status, invoices, payment) open.
  const path = (await headers()).get('x-pathname') ?? '/';
  if (shop.locked && !LOCK_EXEMPT.some((prefix) => path.startsWith(prefix))) {
    return (
      <html lang="en">
        <body
          className="flex min-h-screen items-center justify-center antialiased"
          style={themeStyle(shop.theme)}
          {...themeAttributes(shop.theme)}
        >
          <main className="w-full max-w-sm px-6 py-24 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-brand">{shop.name}</h1>
            <p className="mt-3 text-zinc-600">{shop.passwordMessage || 'Opening soon.'}</p>
            <div className="mt-8">
              <PasswordForm />
            </div>
          </main>
        </body>
      </html>
    );
  }

  const [cart, preview, editing] = await Promise.all([
    shop.locked ? null : getCart(),
    getThemePreview(),
    isEditorPreview(),
  ]);
  return (
    <html lang="en">
      <body
        id="top"
        className="flex min-h-screen flex-col antialiased"
        style={themeStyle(shop.theme)}
        {...themeAttributes(shop.theme)}
      >
        {preview ? (
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#18181b] px-4 py-2 text-center text-xs text-[#fafafa]">
            <span>
              Previewing “{preview.name}” · {preview.industryLabel} · {preview.styleLabel}
            </span>
            <a href={`${path}?${THEME_PREVIEW_PARAM}=off`} className="font-semibold underline">
              Exit preview
            </a>
          </p>
        ) : null}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-page focus:p-2"
        >
          Skip to content
        </a>
        {shop.theme.settings.announcement ? (
          <p
            data-section="announcement"
            className="store-announcement bg-accent px-4 py-2.5 text-center text-xs font-medium tracking-[0.06em] text-accent-contrast sm:text-[0.8125rem]"
          >
            {shop.theme.settings.announcement}
          </p>
        ) : null}
        <StoreHeader shop={shop} path={path} itemCount={cart?.itemCount ?? 0} />
        <main id="main" className="store-main store-container flex-1">
          {children}
        </main>
        <StoreFooter shop={shop} />
        {shop.theme.settings.cartStyle === 'drawer' ? (
          <CartDrawer
            cart={cart}
            freeShipping={shop.apps.freeShippingBar}
            baseCurrency={shop.baseCurrency}
            taxesIncluded={shop.pricesIncludeTax}
          />
        ) : null}
        <StoreApps apps={shop.apps} />
        {editing ? <EditorBridge adminOrigin={adminOrigin} /> : null}
        {shop.theme.settings.motion === 'lively' ? <ScrollReveal /> : null}
      </body>
    </html>
  );
}
