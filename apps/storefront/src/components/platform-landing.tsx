/* eslint-disable @next/next/no-html-link-for-pages -- the root layout picks the marketing page from the request path, so links between marketing pages must be full page loads, not client navigations. */
import { BRAND } from '@repo/contracts';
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
    page === '/pricing' || page === '/' ? fetchPublicPlans() : Promise.resolve(null),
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
  // The product entity (category, prices, features) on the home page too: assistants learn
  // what the brand is from there first.
  if ((page === '/pricing' || page === '/') && plans?.length) {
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
    <section
      aria-labelledby="platform-not-found-title"
      className="relative isolate overflow-hidden bg-mk-subtle px-5 py-20 sm:px-8 sm:py-28 lg:py-36"
    >
      {/* Unknown paths get no title from the layout's metadata; React hoists this into <head>. */}
      <title>{`Page not found | ${BRAND.name}`}</title>
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-24 -z-10 size-[28rem] rounded-full bg-mk-accent/10 blur-3xl"
      />
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-mk-line bg-mk-bg px-4 py-2 text-xs font-semibold tracking-[0.12em] text-mk-accent uppercase">
            <span className="size-1.5 rounded-full bg-mk-accent" />
            404 · Page not found
          </p>
          <h1
            id="platform-not-found-title"
            className="mt-7 font-[family-name:var(--font-display)] text-4xl leading-[1.05] font-semibold tracking-[-0.04em] text-mk-fg sm:text-6xl"
          >
            This page took a wrong turn.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-mk-muted sm:text-lg">
            The address may be outdated or incomplete. Find your way back with one of these useful
            places.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a
              href="/"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-mk-fg px-6 py-3 text-sm font-semibold text-mk-bg transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
            >
              Back to Make E Shop
            </a>
            <a
              href="/templates"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-mk-line bg-mk-bg px-6 py-3 text-sm font-semibold text-mk-fg transition hover:bg-mk-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
            >
              Explore templates
            </a>
          </div>
        </div>

        <nav aria-label="Helpful pages" className="mx-auto mt-16 max-w-4xl">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Plans and pricing',
                description: 'Compare plans and fees.',
                href: '/pricing',
              },
              {
                title: 'Setup guides',
                description: 'Get your store ready to sell.',
                href: '/guides',
              },
              {
                title: 'Ecommerce insights',
                description: 'Read practical store advice.',
                href: '/blog',
              },
              { title: 'Talk to us', description: 'Get help from our team.', href: '/contact' },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="group flex h-full min-h-28 flex-col justify-between rounded-2xl border border-mk-line bg-mk-bg p-5 transition hover:-translate-y-0.5 hover:border-mk-accent/40 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
                >
                  <span>
                    <span className="block font-semibold text-mk-fg">{item.title}</span>
                    <span className="mt-1 block text-sm leading-5 text-mk-muted">
                      {item.description}
                    </span>
                  </span>
                  <span className="mt-4 text-sm font-semibold text-mk-accent" aria-hidden="true">
                    Explore <span className="transition group-hover:translate-x-1">→</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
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
