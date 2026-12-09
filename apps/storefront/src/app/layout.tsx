import { BRAND, THEME_PREVIEW_PARAM } from '@repo/contracts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { StoreFooter } from '@/components/footer/store-footer';
import { StoreHeader } from '@/components/header/store-header';
import { PlatformSite } from '@/components/platform-landing';
import { requestHost } from '@/lib/api';
import { marketingMetadata, siteUrl } from '@/lib/seo';
import { StoreApps } from '@/components/apps/store-apps';
import { EditorBridge } from '@/components/editor-bridge';
import { ScrollReveal } from '@/components/landing/scroll-reveal';
import { MarketingAnalytics } from '@/components/landing/marketing-analytics';
import { THEME_SCRIPT } from '@/components/landing/theme-script';
import { getCart, getShop, getThemePreview, isEditorPreview, isRootHost } from '@/lib/shop';
import { themeAttributes, themeStyle } from '@/lib/theme';
import { PasswordForm } from './(store)/password/password-form';
import './globals.css';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

/** The admin origin, allowed to talk to the theme editor's preview frame. */
const adminOrigin = new URL(process.env.ADMIN_PUBLIC_URL ?? 'http://localhost:3100').origin;

const GTM_CONSENT_BOOTSTRAP = `
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
var savedAnalyticsConsent = null;
try {
  savedAnalyticsConsent = window.localStorage.getItem('cp-cookie-consent');
} catch {
  savedAnalyticsConsent = null;
}
gtag('consent', 'default', {
  analytics_storage: savedAnalyticsConsent === 'analytics' ? 'granted' : 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});
gtag('js', new Date());
window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
`;

// Per-request rendering is required for the CSP nonce (see src/proxy.ts) to reach Next's scripts.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  await ensurePlanFacts();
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
      ...marketingMetadata(path),
      icons: {
        icon: [
          { url: '/brand/favicon.ico', sizes: '48x48' },
          { url: '/brand/icon-32.png', type: 'image/png', sizes: '32x32' },
          { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
        ],
        apple: { url: '/brand/apple-touch-icon.png', sizes: '180x180' },
      },
      manifest: '/brand/site.webmanifest',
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
    // Marketing copy quotes the live plans (trial days, prices) from Platform → Plans.
    await ensurePlanFacts();
    const requestHeaders = await headers();
    const path = requestHeaders.get('x-pathname') ?? '/';
    const platform = isRootHost(host);
    return (
      <html lang={platform ? 'en-IN' : 'en'} suppressHydrationWarning={platform}>
        {platform ? (
          <head>
            <script
              id="gtm-consent-default"
              nonce={requestHeaders.get('x-nonce') ?? undefined}
              dangerouslySetInnerHTML={{ __html: GTM_CONSENT_BOOTSTRAP }}
            />
            <script
              async
              src="https://www.googletagmanager.com/gtm.js?id=GTM-K4D2K2TN"
              nonce={requestHeaders.get('x-nonce') ?? undefined}
            />
            <script
              nonce={requestHeaders.get('x-nonce') ?? undefined}
              dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
            />
          </head>
        ) : null}
        <body
          className={`min-h-screen antialiased ${platform ? 'bg-mk-bg text-mk-fg' : 'bg-white text-zinc-900'}`}
        >
          {platform ? (
            <>
              <MarketingAnalytics nonce={requestHeaders.get('x-nonce') ?? undefined} />
              <PlatformSite path={path}>{children}</PlatformSite>
            </>
          ) : (
            children
          )}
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
