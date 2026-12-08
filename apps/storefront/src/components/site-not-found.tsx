import type { Shop } from '@repo/contracts';
import Link from 'next/link';
import { Logo } from '@/components/landing/logo';
import { PlatformNotFound } from '@/components/platform-landing';
import { SearchIcon } from '@/components/header/icons';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { getShop, isRootHost } from '@/lib/shop';

export async function SiteNotFound() {
  const [shop, host] = await Promise.all([getShop(), requestHost()]);
  if (shop) return <StorefrontNotFound shop={shop} />;
  if (isRootHost(host)) return <PlatformNotFound />;
  return <UnknownStoreNotFound />;
}

function UnknownStoreNotFound() {
  const platformUrl = siteUrl();
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-mk-bg px-5 py-16 text-center text-mk-fg">
      <div className="max-w-xl">
        <a
          href={platformUrl}
          aria-label="Make E Shop home"
          className="inline-flex rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mk-fg"
        >
          <Logo size="lg" />
        </a>
        <p className="mt-12 text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">
          Storefront unavailable · 404
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
          We couldn’t find this store.
        </h1>
        <p className="mt-4 text-base leading-7 text-mk-muted">
          Check the web address, or the store may have moved or become unavailable.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={platformUrl}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-mk-fg px-6 py-3 text-sm font-semibold text-mk-bg transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
          >
            Visit Make E Shop
          </a>
          <a
            href={`${platformUrl}/contact`}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-mk-line px-6 py-3 text-sm font-semibold text-mk-fg transition hover:bg-mk-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
          >
            Contact support
          </a>
        </div>
      </div>
    </main>
  );
}

function StorefrontNotFound({ shop }: { shop: Shop }) {
  return (
    <section
      aria-labelledby="store-not-found-title"
      className="mx-auto flex max-w-5xl flex-col items-center px-4 py-14 text-center sm:py-24"
    >
      <p
        aria-hidden="true"
        data-decorative=""
        className="t-display text-[6rem] leading-none text-zinc-200 sm:text-[9rem]"
      >
        404
      </p>
      <p className="eyebrow mt-4 text-zinc-500">PAGE NOT FOUND</p>
      <h1 id="store-not-found-title" className="page-title t-title mt-3">
        We couldn’t find that page.
      </h1>
      <p className="mt-3 max-w-xl text-zinc-600">
        The address may have changed or the page may no longer be available. Search {shop.name} or
        continue browsing.
      </p>
      <form
        action="/search"
        role="search"
        className="relative mt-8 flex w-full max-w-lg flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="not-found-search" className="sr-only">
          Search products
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500" />
          <input
            id="not-found-search"
            name="q"
            type="search"
            placeholder="Search products"
            className="w-full rounded-md border border-zinc-300 bg-transparent py-3 pr-3 pl-10 text-sm placeholder:text-zinc-500"
          />
        </div>
        <button type="submit" className="btn min-h-12 px-5 text-sm">
          Search
        </button>
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
        <Link href="/collections/all" className="btn min-h-12 px-6 py-3">
          Continue shopping
        </Link>
        <Link href="/" className="font-medium underline underline-offset-4">
          Back to {shop.name}
        </Link>
      </div>
      {shop.collections.length > 0 ? (
        <nav aria-label="Popular collections" className="mt-12 w-full">
          <p className="eyebrow text-zinc-500">Popular collections</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {shop.collections.slice(0, 6).map((collection) => (
              <li key={collection.handle}>
                <Link
                  href={`/collections/${collection.handle}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-zinc-300 px-4 py-1.5 text-sm text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                >
                  {collection.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </section>
  );
}
