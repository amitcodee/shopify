/* eslint-disable @next/next/no-html-link-for-pages -- the root layout picks the marketing page from the request path, so links between marketing pages must be full page loads, not client navigations. */
import type { ReactNode } from 'react';
import { breadcrumbs, jsonLd, marketingWebPage, siteGraph, softwareApplication } from '@/lib/seo';
import { marketingPageInfo } from './landing/search-content';
import { CinematicHome } from './landing/home-cinematic';
import { MarketingShell } from './landing/marketing-shell';
import { fetchContact, fetchPublicPlans } from './landing/public-api';

const SECTION_NAMES: Record<string, string> = {
  pricing: 'Pricing',
  templates: 'Templates',
  features: 'Features',
  guides: 'Guides',
  legal: 'Legal',
  switch: 'Switch',
  security: 'Security',
  contact: 'Contact',
  about: 'About',
};

const titleCase = (slug: string) =>
  slug
    .split('-')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ');

/** Structured data for search engines and answer engines on every marketing page. */
async function StructuredData({ page }: { page: string }) {
  if (!marketingPageInfo(page)) return null;
  const [contact, plans] = await Promise.all([
    fetchContact(),
    page === '/pricing' ? fetchPublicPlans() : Promise.resolve(null),
  ]);
  const segments = page.split('/').filter(Boolean);
  const blocks: unknown[] = [
    siteGraph({
      email: contact.supportEmail,
      phone: contact.supportPhone,
      legalName: contact.legalName,
      address: contact.registeredAddress,
    }),
    marketingWebPage(page),
  ];
  if (page === '/pricing' && plans?.length) {
    blocks.push(softwareApplication(plans));
  }
  if (segments.length) {
    blocks.push(
      breadcrumbs(
        segments.map((seg, i) => ({
          name:
            marketingPageInfo(`/${segments.slice(0, i + 1).join('/')}`)?.label ??
            SECTION_NAMES[seg] ??
            titleCase(seg),
          path: `/${segments.slice(0, i + 1).join('/')}`,
        })),
        page,
      ),
    );
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(blocks) }} />;
}

export function PlatformNotFound() {
  return (
    <div className="bg-mk-subtle px-4 py-32 text-center sm:px-6">
      <p className="text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">404</p>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-mk-fg sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 text-lg text-mk-muted">The page you are looking for does not exist.</p>
      <a
        href="/"
        className="mt-9 inline-block rounded-full bg-mk-fg px-5 py-3 text-sm font-semibold text-mk-bg hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
      >
        Back to home
      </a>
    </div>
  );
}

/**
 * Root-host routing: the home page, or the route's own page. Marketing routes render; store-only
 * routes (app/(store)) and unknown paths reach not-found.tsx, which shows PlatformNotFound.
 */
export function PlatformSite({ path, children }: { path: string; children: ReactNode }) {
  const page = path.replace(/\/+$/, '') || '/';
  const home = page === '/';
  return (
    <MarketingShell>
      <StructuredData page={page} />
      {home ? <CinematicHome /> : children}
    </MarketingShell>
  );
}
