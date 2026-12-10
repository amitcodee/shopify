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
import {
  getCart,
  getShop,
  getThemePreview,
  getWishlistIds,
  isEditorPreview,
  isRootHost,
} from '@/lib/shop';
import { WishlistProvider } from '@/components/wishlist-context';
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
  if (shop) {
    const { seo } = shop.apps;
    const description = seo.homeDescription || `Shop ${shop.name}`;
    const images = seo.shareImageUrl ? [{ url: seo.shareImageUrl }] : undefined;
    return {
      title: { default: seo.homeTitle || shop.name, template: `%s · ${shop.name}` },
      description,
      openGraph: { siteName: shop.name, type: 'website', description, images },
      twitter: { card: images ? 'summary_large_image' : 'summary', images },
      verification: {
        google: seo.googleVerification || undefined,
        other: seo.bingVerification ? { 'msvalidate.01': seo.bingVerification } : undefined,
      },
      icons: shop.theme.settings.faviconUrl
        ? { icon: shop.theme.settings.faviconUrl, apple: shop.theme.settings.faviconUrl }
        : undefined,
    };
  }
  return { title: BRAND.name, robots: { index: false } };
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
          className="flex min-h-screen items-center justify-center bg-zinc-50 antialiased"
          style={themeStyle(shop.theme)}
          {...themeAttributes(shop.theme)}
        >
          <main className="w-full max-w-md px-5 py-16">
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm sm:p-10">
              {shop.theme.settings.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={shop.theme.settings.logoUrl}
                  alt={shop.name}
                  className="mx-auto h-12 w-auto max-w-[200px] object-contain"
                />
              ) : (
                <h1 className="text-3xl font-bold tracking-tight text-brand">{shop.name}</h1>
              )}
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700">
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className="h-3.5 w-3.5">
                  <path
                    fillRule="evenodd"
                    d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
                    clipRule="evenodd"
                  />
                </svg>
                Opening soon
              </span>
              <p className="mt-4 text-zinc-600">
                {shop.passwordMessage || 'We are getting ready. Enter the password to look around.'}
              </p>
              <div className="mt-8">
                <PasswordForm />
              </div>
            </div>
            <p className="mt-6 text-center text-xs text-zinc-500">
              Are you the store owner?{' '}
              <a href={adminOrigin} className="font-medium text-zinc-700 underline">
                Log in to your admin
              </a>{' '}
              to see the password or open the store.
            </p>
          </main>
        </body>
      </html>
    );
  }

  const [cart, preview, editing, wishlistIds] = await Promise.all([
    shop.locked ? null : getCart(),
    getThemePreview(),
    isEditorPreview(),
    shop.locked ? null : getWishlistIds(),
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
        {shop.theme.settings.announcement && shop.theme.settings.showAnnouncement ? (
          <p
            data-section="announcement"
            className="store-announcement bg-accent px-4 py-2.5 text-center text-xs font-medium tracking-[0.06em] text-accent-contrast sm:text-[0.8125rem]"
          >
            {shop.theme.settings.announcement}
          </p>
        ) : null}
        <WishlistProvider initialIds={wishlistIds}>
          <StoreHeader shop={shop} path={path} itemCount={cart?.itemCount ?? 0} />
          <main id="main" className="store-main store-container flex-1">
            {children}
          </main>
        </WishlistProvider>
        <StoreFooter shop={shop} />
        {shop.theme.settings.cartStyle === 'drawer' ? (
          <CartDrawer
            cart={cart}
            freeShipping={shop.apps.freeShippingBar}
            baseCurrency={shop.baseCurrency}
            taxesIncluded={shop.pricesIncludeTax}
          />
        ) : null}
        <StoreApps
          apps={shop.apps}
          policies={shop.policies.map((p) => p.kind)}
          nonce={(await headers()).get('x-nonce') ?? undefined}
        />
        {editing ? <EditorBridge adminOrigin={adminOrigin} /> : null}
        {shop.theme.settings.motion === 'lively' ? <ScrollReveal /> : null}
      </body>
    </html>
  );
}
