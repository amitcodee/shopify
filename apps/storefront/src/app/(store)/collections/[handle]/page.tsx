import type { ProductCardPage, StorefrontCollection } from '@repo/contracts';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/product/breadcrumbs';
import {
  type CatalogSearchParams,
  catalogHref,
  catalogParams,
} from '@/components/product/catalog-params';
import { CatalogToolbar } from '@/components/product/catalog-toolbar';
import { EmptyState } from '@/components/product/empty-state';
import { PageLinks, ProductGrid } from '@/components/product-grid';
import { isNotFound, sf } from '@/lib/api';
import { srcSetFor } from '@/lib/images';
import { getShop, storeOrigin } from '@/lib/shop';
import { jsonLd } from '@/lib/seo';

async function getCollection(handle: string): Promise<StorefrontCollection | null> {
  if (handle === 'all') return { title: 'All products', handle: 'all', description: '' };
  try {
    return await sf<StorefrontCollection>(`/collections/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const collection = await getCollection((await params).handle);
  if (!collection) return {};
  const description =
    collection.seoDescription ?? (collection.description.slice(0, 160) || undefined);
  const title = collection.seoTitle ?? collection.title;
  const canonical = `${await storeOrigin()}/collections/${collection.handle}`;
  const images = collection.image ? [collection.image.url] : undefined;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      title,
      description,
      images,
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title,
      description,
      images,
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const { handle } = await params;
  const { sort, inStock, page } = catalogParams(await searchParams);

  const [shop, collection] = await Promise.all([getShop(), getCollection(handle)]);
  if (!shop || !collection) notFound();
  const products = await sf<ProductCardPage>('/products', {
    query: {
      collection: handle === 'all' ? undefined : handle,
      sort,
      page,
      inStock: inStock ? 'true' : undefined,
    },
  });
  const path = `/collections/${collection.handle}`;

  const origin = await storeOrigin();
  const collectionUrl = `${origin}/collections/${collection.handle}`;
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.title,
    url: collectionUrl,
    description: collection.description || undefined,
    ...(collection.image ? { image: collection.image.url } : {}),
    numberOfItems: products.total,
    isPartOf: { '@type': 'WebSite', url: `${origin}/` },
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Collections', item: `${origin}/collections` },
      { '@type': 'ListItem', position: 3, name: collection.title, item: collectionUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd([structured, breadcrumbLd]) }}
      />
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Collections', href: '/collections' },
          { label: collection.title },
        ]}
      />
      {collection.image ? (
        <div className="mb-8 overflow-hidden rounded-xl bg-zinc-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={collection.image.url}
            srcSet={srcSetFor(
              collection.image.url,
              collection.image.renditions,
              collection.image.width,
            )}
            sizes="(min-width: 1312px) 1280px, 100vw"
            alt={collection.image.alt}
            width={collection.image.width}
            height={collection.image.height}
            fetchPriority="high"
            className="aspect-[16/9] w-full object-cover sm:aspect-[3/1]"
          />
        </div>
      ) : null}
      <header className="mb-8 max-w-3xl">
        <h1 className="page-title t-title text-zinc-900">{collection.title}</h1>
        {collection.description ? (
          <p className="mt-3 text-base leading-relaxed text-zinc-600">{collection.description}</p>
        ) : null}
      </header>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-zinc-200 py-3">
        <p className="text-sm text-zinc-500" aria-live="polite">
          {products.total} {products.total === 1 ? 'product' : 'products'}
        </p>
        {products.total > 0 || inStock ? (
          <CatalogToolbar action={path} sort={sort} inStock={inStock} />
        ) : null}
      </div>
      {products.items.length === 0 ? (
        inStock ? (
          <EmptyState
            title="Nothing in stock right now"
            action={{
              href: catalogHref(path, { sort, inStock: false }),
              label: 'Show all products',
            }}
          >
            Everything in this collection is sold out at the moment.
          </EmptyState>
        ) : (
          <EmptyState
            icon="bag"
            title={page > 1 ? 'No more products' : 'This collection is empty'}
            action={
              page > 1
                ? { href: catalogHref(path, { sort, inStock }), label: 'Back to the first page' }
                : { href: '/collections/all', label: 'Browse all products' }
            }
          >
            {page > 1
              ? 'There are no products on this page.'
              : 'There are no products here yet. Take a look around the rest of the store.'}
          </EmptyState>
        )
      ) : (
        <ProductGrid
          products={products.items}
          currency={shop.currency}
          theme={shop.theme.settings}
          collection={collection.handle === 'all' ? undefined : collection.handle}
          eagerFirstRow
        />
      )}
      <PageLinks
        page={products.page}
        pageSize={products.pageSize}
        total={products.total}
        hrefFor={(p) => catalogHref(path, { sort, inStock, page: p })}
      />
    </>
  );
}
