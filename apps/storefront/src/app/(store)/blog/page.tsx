import type { BlogPostCard, Paginated } from '@repo/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PostCard } from '@/components/blog/post-card';
import { MarketingBlogIndex } from '@/components/landing/marketing-blog';
import { PageLinks } from '@/components/product-grid';
import { requestHost, sf } from '@/lib/api';
import { jsonLd, marketingMetadata, siteUrl } from '@/lib/seo';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; page?: string }>;
}): Promise<Metadata> {
  const { tag, page } = await searchParams;
  if (!(await getShop()) && isRootHost(await requestHost())) {
    const metadata = marketingMetadata('/blog');
    return {
      ...metadata,
      alternates: {
        ...metadata.alternates,
        types: {
          'application/rss+xml': [{ url: `${siteUrl()}/blog/feed.xml`, title: 'Make E Shop Blog' }],
        },
      },
    };
  }
  const [shop, origin] = await Promise.all([getShop(), storeOrigin()]);
  const name = shop?.name ?? 'Our store';
  const title = tag ? `${tag} · Blog` : 'Blog';
  const description = tag
    ? `Articles about ${tag} from ${name}.`
    : `News, guides and stories from ${name}.`;
  return {
    title,
    description,
    alternates: {
      // Tag and later pages point at the main blog, so search engines index one listing.
      canonical: `${origin}/blog`,
      types: { 'application/rss+xml': [{ url: `${origin}/blog/feed.xml`, title: `${name} Blog` }] },
    },
    robots: tag || (Number(page) || 1) > 1 ? { index: false, follow: true } : undefined,
    openGraph: { type: 'website', url: `${origin}/blog`, title: `${name} Blog`, description },
  };
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; page?: string }>;
}) {
  const { tag, page: rawPage } = await searchParams;
  if (!(await getShop()) && isRootHost(await requestHost())) return <MarketingBlogIndex />;
  const page = Math.max(1, Number(rawPage) || 1);
  const [posts, shop, origin] = await Promise.all([
    sf<Paginated<BlogPostCard>>('/blog', { query: { tag: tag?.slice(0, 40), page } }),
    getShop(),
    storeOrigin(),
  ]);
  const href = (p: number) =>
    `/blog?${new URLSearchParams({ ...(tag ? { tag } : {}), page: String(p) })}`;
  const featured = page === 1 && !tag ? posts.items[0] : undefined;
  const rest = featured ? posts.items.slice(1) : posts.items;
  const tags = [...new Set(posts.items.flatMap((p) => p.tags))].slice(0, 12);

  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${origin}/blog#blog`,
    name: `${shop?.name ?? ''} Blog`,
    url: `${origin}/blog`,
    publisher: { '@type': 'Organization', name: shop?.name, url: origin },
    blogPost: posts.items.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title.slice(0, 110),
      url: `${origin}/blog/${p.handle}`,
      datePublished: p.publishedAt,
      image: p.coverImageUrl || undefined,
      author: p.author ? { '@type': 'Person', name: p.author } : undefined,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <header className="border-b border-zinc-200 pb-8">
        <p className="eyebrow text-zinc-500">Journal</p>
        <h1 className="page-title t-title mt-2">{tag ? `Blog · ${tag}` : 'Blog'}</h1>
        {tags.length > 1 || tag ? (
          <nav aria-label="Topics" className="mt-6 flex flex-wrap gap-2 text-sm">
            <Link
              href="/blog"
              className={`rounded-full px-3 py-1 ${!tag ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'}`}
              aria-current={!tag ? 'page' : undefined}
            >
              All
            </Link>
            {tags.map((t) => (
              <Link
                key={t}
                href={`/blog?tag=${encodeURIComponent(t)}`}
                aria-current={tag === t ? 'page' : undefined}
                className={`rounded-full px-3 py-1 ${tag === t ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'}`}
              >
                {t}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      {posts.items.length === 0 ? (
        <p className="mt-10 text-zinc-600">No posts yet. Check back soon.</p>
      ) : (
        <>
          {featured ? (
            <article className="group relative mt-10 grid items-center gap-8 md:grid-cols-2">
              {featured.coverImageUrl ? (
                <div className="overflow-hidden rounded-2xl bg-zinc-100">
                  {/* eslint-disable-next-line @next/next/no-img-element -- merchant upload */}
                  <img
                    src={featured.coverImageUrl}
                    alt={featured.coverImageAlt}
                    fetchPriority="high"
                    className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              ) : null}
              <div className={featured.coverImageUrl ? '' : 'md:col-span-2'}>
                <p className="eyebrow text-zinc-500">
                  Latest ·{' '}
                  <time dateTime={featured.publishedAt}>
                    {new Date(featured.publishedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </time>
                  {` · ${featured.readingMinutes} min read`}
                </p>
                <h2 className="t-title mt-3 text-3xl break-words sm:text-4xl">
                  <Link
                    href={`/blog/${featured.handle}`}
                    className="decoration-1 underline-offset-4 after:absolute after:inset-0 group-hover:underline"
                  >
                    {featured.title}
                  </Link>
                </h2>
                {featured.excerpt ? (
                  <p className="mt-4 line-clamp-4 text-lg leading-relaxed text-zinc-600">
                    {featured.excerpt}
                  </p>
                ) : null}
                <span
                  aria-hidden="true"
                  className="mt-6 inline-block text-sm font-medium text-zinc-900"
                >
                  Read the story{' '}
                  <span className="inline-block transition group-hover:translate-x-1">→</span>
                </span>
              </div>
            </article>
          ) : null}
          {rest.length ? (
            <ul className="mt-14 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <li key={post.handle}>
                  <PostCard post={post} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
      <PageLinks page={posts.page} pageSize={posts.pageSize} total={posts.total} hrefFor={href} />
    </>
  );
}
