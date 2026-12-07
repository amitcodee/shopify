import type {
  ProductCard,
  ProductCardPage,
  RecentReview,
  StorefrontCollection,
  ThemeBlockOf,
} from '@repo/contracts';
import Link from 'next/link';
import { Price, ProductGrid } from '@/components/product-grid';
import { sf, StorefrontApiError } from '@/lib/api';
import { srcSetFor } from '@/lib/images';
import type { BlockContext } from './content-block';
import { ProductTabs, VideoTile } from './content-block-client';
import { ProductTile } from './product-tile';
import { ScrollRow } from './scroll-row';
import { SectionHeader } from './section-header';

const ROW_SIZES = '(min-width: 1024px) 24vw, (min-width: 640px) 30vw, 44vw';

/** API errors (a collection removed meanwhile) hide a block; anything else is rethrown. */
function orNull<T>(error: unknown): T | null {
  if (error instanceof StorefrontApiError) return null;
  throw error;
}

async function productsOf(handle: string, pageSize: number): Promise<ProductCard[]> {
  const page = await sf<ProductCardPage>('/products', {
    query: { pageSize, ...(handle ? { collection: handle } : {}) },
  }).catch(orNull<ProductCardPage>);
  return page?.items ?? [];
}

function Row({ products, context }: { products: ProductCard[]; context: BlockContext }) {
  return products.map((p) => (
    <li
      key={p.id}
      className="relative w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[calc(25%-1.125rem)]"
    >
      <ProductTile
        product={p}
        currency={context.currency}
        theme={context.theme}
        sizes={ROW_SIZES}
      />
    </li>
  ));
}

// ── Featured collection: grid, scrolling row, spotlight or list ─────────────────

export async function CollectionBlock({
  block,
  context,
}: {
  block: ThemeBlockOf<'collection'>;
  context: BlockContext;
}) {
  const products = await productsOf(block.handle, Number(block.limit));
  if (products.length === 0) return null;
  const href = block.handle ? `/collections/${block.handle}` : '/collections/all';
  const id = `block-${block.id}-heading`;
  const title = block.title || (block.handle ? 'Shop the collection' : 'New in');
  const button = block.buttonLabel ? (
    <div className="mt-8 text-center">
      <Link href={href} className="btn min-h-12 px-8 py-3 text-sm">
        {block.buttonLabel}
      </Link>
    </div>
  ) : null;

  if (block.layout === 'carousel') {
    return (
      <section aria-labelledby={id} className="store-section">
        <ScrollRow id={id} title={title} href={href}>
          <Row products={products} context={context} />
        </ScrollRow>
      </section>
    );
  }

  if (block.layout === 'spotlight') {
    const [lead, ...rest] = products;
    return (
      <section aria-labelledby={id} className="store-section">
        <SectionHeader id={id} title={title} href={href} />
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          <div className="lg:[&_.card-media]:aspect-[4/5]">
            <ProductTile
              product={lead!}
              currency={context.currency}
              theme={context.theme}
              sizes="(min-width: 1024px) 50vw, 100vw"
            />
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6">
            {rest.slice(0, 4).map((p) => (
              <li key={p.id} className="relative">
                <ProductTile
                  product={p}
                  currency={context.currency}
                  theme={context.theme}
                  sizes="(min-width: 1024px) 25vw, 50vw"
                />
              </li>
            ))}
          </ul>
        </div>
        {button}
      </section>
    );
  }

  if (block.layout === 'list') {
    return (
      <section aria-labelledby={id} className="store-section">
        <SectionHeader id={id} title={title} href={href} />
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p.id} className="border-b border-zinc-200">
              <Link href={`/products/${p.handle}`} className="group flex items-center gap-4 py-4">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface sm:size-24">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- product photo
                    <img
                      src={p.imageUrl}
                      srcSet={srcSetFor(p.imageUrl, p.imageRenditions)}
                      sizes="6rem"
                      alt={p.imageAlt}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words group-hover:underline">
                    {p.title}
                  </span>
                  <span className="mt-1 block text-sm">
                    <Price
                      min={p.minPrice}
                      max={p.maxPrice}
                      compareAt={p.compareAtPrice}
                      currency={context.currency}
                    />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-lg text-zinc-400 transition group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {button}
      </section>
    );
  }

  return (
    <section aria-labelledby={id} className="store-section">
      <SectionHeader id={id} title={title} href={href} />
      <ProductGrid products={products} currency={context.currency} theme={context.theme} />
      {button}
    </section>
  );
}

// ── Product tabs ───────────────────────────────────────────────────────────────

export async function ProductTabsBlock({
  block,
  context,
}: {
  block: ThemeBlockOf<'productTabs'>;
  context: BlockContext;
}) {
  const tabs = block.tabs.filter((t) => t.label);
  if (tabs.length === 0) return null;
  const lists = await Promise.all(tabs.map((t) => productsOf(t.handle, Number(block.limit))));
  const panels = tabs
    .map((tab, i) => ({ tab, products: lists[i] ?? [] }))
    .filter((p) => p.products.length > 0)
    .map(({ tab, products }) => ({
      label: tab.label,
      href: tab.handle ? `/collections/${tab.handle}` : '/collections/all',
      content:
        block.layout === 'carousel' ? (
          <ul className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:thin] sm:gap-6">
            <Row products={products} context={context} />
          </ul>
        ) : (
          <ProductGrid products={products} currency={context.currency} theme={context.theme} />
        ),
    }));
  if (panels.length === 0) return null;
  return (
    <section className="store-section">
      {block.title ? (
        <h2 className="t-title mb-6 text-center text-3xl break-words sm:text-4xl">{block.title}</h2>
      ) : null}
      <ProductTabs id={block.id} panels={panels} />
    </section>
  );
}

// ── Collection list: grid, slider, circles, overlay or mosaic ───────────────────

interface CollectionCardData {
  title: string;
  handle: string;
  image: string | null;
  srcSet?: string;
}

async function collectionCards(handles: string[]): Promise<CollectionCardData[]> {
  const all = await sf<StorefrontCollection[]>('/collections').catch(
    orNull<StorefrontCollection[]>,
  );
  if (!all) return [];
  const picked = handles.length
    ? handles
        .map((h) => all.find((c) => c.handle === h))
        .filter((c): c is StorefrontCollection => Boolean(c))
    : all.slice(0, 12);
  return Promise.all(
    picked.map(async (c) => {
      if (c.image) {
        return {
          title: c.title,
          handle: c.handle,
          image: c.image.url,
          srcSet: srcSetFor(c.image.url, c.image.renditions),
        };
      }
      // No cover of its own: the newest product's photo stands in.
      const [first] = await productsOf(c.handle, 1);
      return {
        title: c.title,
        handle: c.handle,
        image: first?.imageUrl ?? null,
        srcSet: first?.imageUrl ? srcSetFor(first.imageUrl, first.imageRenditions) : undefined,
      };
    }),
  );
}

const COLS = {
  '2': 'grid-cols-2',
  '3': 'grid-cols-2 lg:grid-cols-3',
  '4': 'grid-cols-2 lg:grid-cols-4',
} as const;

function CardImage({
  card,
  sizes,
  className = '',
}: {
  card: CollectionCardData;
  sizes: string;
  className?: string;
}) {
  return card.image ? (
    // eslint-disable-next-line @next/next/no-img-element -- collection photo
    <img
      src={card.image}
      srcSet={card.srcSet}
      sizes={card.srcSet ? sizes : undefined}
      alt=""
      loading="lazy"
      decoding="async"
      className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] ${className}`}
    />
  ) : (
    <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,var(--store-accent),transparent_65%)] opacity-40" />
  );
}

export async function CollectionListBlock({ block }: { block: ThemeBlockOf<'collectionList'> }) {
  const cards = await collectionCards(block.items.map((i) => i.handle).filter(Boolean));
  if (cards.length === 0) return null;
  const id = `block-${block.id}-heading`;
  const title = block.title || 'Shop by collection';

  if (block.layout === 'slider') {
    return (
      <section aria-labelledby={id} className="store-section">
        <ScrollRow id={id} title={title} href="/collections">
          {cards.map((card) => (
            <li
              key={card.handle}
              className="relative w-[70%] shrink-0 snap-start sm:w-[40%] lg:w-[calc(25%-1.125rem)]"
            >
              <Link href={`/collections/${card.handle}`} className="group block">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-surface">
                  <CardImage card={card} sizes="(min-width: 1024px) 25vw, 70vw" />
                </span>
                <span className="mt-3 flex items-center justify-between font-semibold">
                  {card.title}
                  <span aria-hidden="true" className="transition group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ScrollRow>
      </section>
    );
  }

  const heading = (
    <SectionHeader id={id} title={title} href="/collections" linkLabel="All collections" />
  );

  if (block.layout === 'circles') {
    return (
      <section aria-labelledby={id} className="store-section">
        {heading}
        <ul className="flex snap-x gap-5 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center sm:gap-8 sm:overflow-visible">
          {cards.map((card) => (
            <li key={card.handle} className="shrink-0 snap-start">
              <Link
                href={`/collections/${card.handle}`}
                className="group flex w-24 flex-col items-center gap-3 text-center sm:w-32"
              >
                <span className="relative size-24 overflow-hidden rounded-full bg-surface ring-2 ring-transparent ring-offset-2 ring-offset-[var(--store-bg)] transition group-hover:ring-[var(--store-accent)] sm:size-32">
                  <CardImage card={card} sizes="8rem" />
                </span>
                <span className="text-sm font-semibold break-words">{card.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (block.layout === 'mosaic') {
    const tiles = cards.slice(0, 7);
    return (
      <section aria-labelledby={id} className="store-section">
        {heading}
        <ul className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4">
          {tiles.map((card, i) => (
            <li key={card.handle} className={mosaicSpan(i, tiles.length)}>
              <OverlayCard card={card} large={i === 0} />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (block.layout === 'overlay') {
    return (
      <section aria-labelledby={id} className="store-section">
        {heading}
        <ul className={`grid gap-3 sm:gap-4 ${COLS[block.columns]}`}>
          {cards.map((card) => (
            <li key={card.handle} className="aspect-[4/5]">
              <OverlayCard card={card} />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section aria-labelledby={id} className="store-section">
      {heading}
      <ul className={`grid gap-4 sm:gap-6 ${COLS[block.columns]}`}>
        {cards.map((card) => (
          <li key={card.handle}>
            <Link href={`/collections/${card.handle}`} className="group block">
              <span className="relative block aspect-square overflow-hidden rounded-2xl bg-surface">
                <CardImage card={card} sizes="(min-width: 1024px) 25vw, 50vw" />
              </span>
              <span className="mt-3 flex items-center justify-between gap-2 font-semibold">
                <span className="break-words">{card.title}</span>
                <span aria-hidden="true" className="transition group-hover:translate-x-1">
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Grid spans for mosaic tile `i` of `n`, so the grid has no holes: the first tile is a 2×2
 * feature, the next ones fill the two rows beside it, and any third row is shared out evenly
 * (two columns on phones, four on desktop).
 */
function mosaicSpan(i: number, n: number): string {
  if (i === 0) return n === 1 ? 'col-span-2 lg:col-span-4 row-span-2' : 'col-span-2 row-span-2';
  const rest = n - 1;
  // Desktop: the two rows beside the feature hold four tiles.
  let desk = '';
  if (rest === 1) desk = 'lg:col-span-2 lg:row-span-2';
  else if (rest <= 3) desk = rest === 2 || i === 3 ? 'lg:col-span-2' : '';
  else if (i > 4) desk = rest === 5 ? 'lg:col-span-4' : 'lg:col-span-2';
  // Phones: two columns, so an odd tile at the end takes the full width.
  const phone = rest % 2 === 1 && i === n - 1 ? 'col-span-2' : '';
  if (phone && !desk) desk = 'lg:col-span-1';
  return `${phone} ${desk}`.trim();
}

function OverlayCard({ card, large = false }: { card: CollectionCardData; large?: boolean }) {
  return (
    <Link
      href={`/collections/${card.handle}`}
      className="group relative flex h-full items-end overflow-hidden rounded-2xl bg-brand"
    >
      <CardImage
        card={card}
        sizes={large ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
      <span className="relative p-4 text-white sm:p-5">
        <span
          className={`font-heading block font-semibold break-words ${large ? 'text-2xl sm:text-3xl' : 'text-lg'}`}
        >
          {card.title}
        </span>
        <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold tracking-wide uppercase opacity-90">
          Shop now <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}

// ── Reviews from the store's product reviews ───────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-accent" role="img" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rating)}
      <span className="text-zinc-300">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

export async function ReviewsBlock({ block }: { block: ThemeBlockOf<'reviews'> }) {
  const reviews = await sf<RecentReview[]>('/reviews', {
    query: { limit: block.limit, minRating: block.minRating },
  }).catch(orNull<RecentReview[]>);
  if (!reviews || reviews.length === 0) return null;
  const id = `block-${block.id}-heading`;
  const card = (r: RecentReview) => (
    <figure className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-page p-6">
      <Stars rating={r.rating} />
      {r.title ? <p className="mt-3 font-semibold break-words">{r.title}</p> : null}
      <blockquote className="mt-2 line-clamp-6 flex-1 text-sm leading-relaxed break-words text-zinc-700">
        {r.body}
      </blockquote>
      <figcaption className="mt-5 text-sm">
        <span className="font-semibold">{r.authorName}</span>
        {block.showProduct ? (
          <>
            {' · '}
            <Link
              href={`/products/${r.product.handle}`}
              className="text-zinc-500 underline-offset-2 hover:underline"
            >
              {r.product.title}
            </Link>
          </>
        ) : null}
      </figcaption>
    </figure>
  );
  if (block.layout === 'slider') {
    return (
      <section aria-labelledby={id} className="store-section">
        <ScrollRow id={id} title={block.title || 'Reviews'}>
          {reviews.map((r) => (
            <li
              key={r.id}
              className="relative w-[85%] shrink-0 snap-start sm:w-[45%] lg:w-[calc(33.333%-1rem)]"
            >
              {card(r)}
            </li>
          ))}
        </ScrollRow>
      </section>
    );
  }
  return (
    <section aria-labelledby={id} className="store-section">
      {block.title ? (
        <h2 id={id} className="t-title mb-8 text-center text-3xl break-words sm:text-4xl">
          {block.title}
        </h2>
      ) : null}
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r) => (
          <li key={r.id}>{card(r)}</li>
        ))}
      </ul>
    </section>
  );
}

// ── Video grid ─────────────────────────────────────────────────────────────────

export function VideoGridBlock({ block }: { block: ThemeBlockOf<'videoGrid'> }) {
  const items = block.items.filter((i) => i.url);
  if (items.length === 0) return null;
  return (
    <section className="store-section">
      {block.title ? (
        <h2 className="t-title mb-8 text-center text-3xl break-words sm:text-4xl">{block.title}</h2>
      ) : null}
      <ul className={`grid gap-5 sm:grid-cols-2 ${block.columns === '3' ? 'lg:grid-cols-3' : ''}`}>
        {items.map((item, i) => (
          <li key={i}>
            <VideoTile url={item.url} title={item.title} />
            {item.title ? <p className="mt-3 font-semibold break-words">{item.title}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
