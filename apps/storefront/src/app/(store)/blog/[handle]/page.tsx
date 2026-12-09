import { BRAND, inlineToText, type StorefrontBlogPost } from '@repo/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleBody, tableOfContents } from '@/components/blog/article';
import { MarketingBlogArticle } from '@/components/landing/marketing-blog';
import { findMarketingArticle } from '@/components/landing/blog-data';
import { PHOTOS } from '@/components/landing/photos';
import { PostCard } from '@/components/blog/post-card';
import { PlainText } from '@/components/content';
import { isNotFound, requestHost, sf } from '@/lib/api';
import { jsonLd, marketingMetadata, siteUrl } from '@/lib/seo';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

async function getPost(handle: string): Promise<StorefrontBlogPost | null> {
  try {
    return await sf<StorefrontBlogPost>(`/blog/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

/** Updated is worth showing (and telling search engines) only if it is a different day. */
const wasUpdated = (p: StorefrontBlogPost) =>
  new Date(p.updatedAt).toDateString() !== new Date(p.publishedAt).toDateString() &&
  new Date(p.updatedAt) > new Date(p.publishedAt);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  if (!(await getShop()) && isRootHost(await requestHost())) {
    await ensurePlanFacts();
    const article = findMarketingArticle(handle);
    if (!article) return { robots: { index: false, follow: true } };
    const path = `/blog/${article.slug}`;
    const url = `${siteUrl()}${path}`;
    const base = marketingMetadata(path);
    const photo = PHOTOS[article.photo];
    const image = {
      url: `${siteUrl()}/media/marketing/${article.photo}.webp`,
      width: photo.w,
      height: photo.h,
      alt: photo.alt,
    };
    return {
      ...base,
      authors: [{ name: BRAND.name, url: `${siteUrl()}/about` }],
      alternates: {
        ...base.alternates,
        types: { 'text/markdown': `${url}/index.md` },
      },
      openGraph: {
        ...base.openGraph,
        type: 'article',
        publishedTime: article.publishedAt,
        modifiedTime: article.updatedAt,
        authors: [`${siteUrl()}/about`],
        images: [image],
      },
      twitter: { ...base.twitter, card: 'summary_large_image', images: [image] },
    };
  }
  const post = await getPost(handle);
  if (!post) return {};
  const url = `${await storeOrigin()}/blog/${post.handle}`;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || undefined;
  const images = post.coverImageUrl
    ? [{ url: post.coverImageUrl, alt: post.coverImageAlt || post.title }]
    : undefined;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      types: { 'text/markdown': `${url}/index.md` },
    },
    robots: post.noindex ? { index: false, follow: true } : undefined,
    authors: post.author ? [{ name: post.author }] : undefined,
    keywords: post.tags.length ? post.tags : undefined,
    openGraph: {
      type: 'article',
      url,
      title,
      description,
      images,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: post.author ? [post.author] : undefined,
      tags: post.tags,
    },
    twitter: {
      card: post.coverImageUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!(await getShop()) && isRootHost(await requestHost())) {
    await ensurePlanFacts();
    const article = findMarketingArticle(handle);
    if (!article) notFound();
    return <MarketingBlogArticle article={article} />;
  }
  const post = await getPost(handle);
  if (!post) notFound();
  const [shop, origin] = await Promise.all([getShop(), storeOrigin()]);
  const url = `${origin}/blog/${post.handle}`;
  const toc = tableOfContents(post.blocks).filter((t) => t.level === 2);
  const faqs = post.blocks.flatMap((b) =>
    b.type === 'faq' ? b.items.filter((i) => i.question && i.answer) : [],
  );
  const takeaways = post.blocks.flatMap((b) =>
    b.type === 'takeaways' ? b.items.filter(Boolean).map(inlineToText) : [],
  );

  // Structured data: the article, where it sits in the site, and its questions and answers.
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      mainEntityOfPage: url,
      headline: post.title.slice(0, 110),
      description: post.seoDescription || post.excerpt || undefined,
      image: post.coverImageUrl ? [post.coverImageUrl] : undefined,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      wordCount: post.wordCount,
      timeRequired: `PT${post.readingMinutes}M`,
      inLanguage: 'en',
      keywords: post.tags.length ? post.tags.join(', ') : undefined,
      articleSection: post.tags[0],
      // A short summary answer engines can quote (also visible on the page as key takeaways).
      abstract: takeaways.length ? takeaways.join(' ') : undefined,
      author: post.author
        ? { '@type': 'Person', name: post.author }
        : { '@type': 'Organization', name: shop?.name, url: origin },
      publisher: { '@type': 'Organization', name: shop?.name, url: origin },
      isPartOf: { '@type': 'Blog', '@id': `${origin}/blog#blog`, name: `${shop?.name ?? ''} Blog` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '[data-summary]', '[data-takeaways]'],
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${origin}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
  ];
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: inlineToText(f.answer) },
      })),
    });
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({ '@context': 'https://schema.org', '@graph': graph }),
        }}
      />
      <article>
        <header className="mx-auto max-w-3xl text-center">
          <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
            <Link href="/blog" className="hover:text-zinc-900 hover:underline">
              Blog
            </Link>
            {post.tags[0] ? (
              <>
                <span aria-hidden="true"> / </span>
                <Link
                  href={`/blog?tag=${encodeURIComponent(post.tags[0])}`}
                  className="hover:text-zinc-900 hover:underline"
                >
                  {post.tags[0]}
                </Link>
              </>
            ) : null}
          </nav>
          <h1 className="page-title t-title mt-5 text-balance">{post.title}</h1>
          {post.excerpt ? (
            <p
              data-summary
              className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600"
            >
              {post.excerpt}
            </p>
          ) : null}
          <p className="eyebrow mt-6 text-zinc-500">
            {post.author ? <span>By {post.author} · </span> : null}
            <time dateTime={post.publishedAt}>{longDate(post.publishedAt)}</time>
            {' · '}
            {post.readingMinutes} min read
          </p>
          {wasUpdated(post) ? (
            <p className="mt-2 text-xs text-zinc-500">
              Updated <time dateTime={post.updatedAt}>{longDate(post.updatedAt)}</time>
            </p>
          ) : null}
        </header>

        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- merchant upload, any size
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt}
            fetchPriority="high"
            className="mx-auto mt-10 aspect-[16/9] w-full max-w-5xl rounded-2xl bg-zinc-100 object-cover"
          />
        ) : null}

        <div className="mx-auto mt-12 grid max-w-5xl gap-12 lg:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="min-w-0 max-w-2xl lg:order-1">
            {post.blocks.length ? (
              <ArticleBody blocks={post.blocks} currency={shop?.currency ?? 'INR'} />
            ) : (
              <div className="text-[1.0625rem] leading-[1.8]">
                <PlainText body={post.body} />
              </div>
            )}

            {post.tags.length > 0 ? (
              <p className="mt-12 flex flex-wrap gap-2 border-t border-zinc-200 pt-8 text-sm">
                {post.tags.map((t) => (
                  <Link
                    key={t}
                    href={`/blog?tag=${encodeURIComponent(t)}`}
                    className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700 hover:bg-zinc-200"
                  >
                    {t}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>

          {toc.length >= 2 ? (
            <nav
              aria-label="On this page"
              className="order-first lg:order-2 lg:sticky lg:top-24 lg:self-start"
            >
              <p className="eyebrow text-zinc-500">On this page</p>
              <ol className="mt-3 space-y-2 border-l border-zinc-200 text-sm">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="-ml-px block border-l border-transparent pl-4 text-zinc-600 hover:border-zinc-900 hover:text-zinc-900"
                    >
                      {t.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
        </div>
      </article>

      {post.related.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="mx-auto mt-20 max-w-5xl border-t border-zinc-200 pt-12"
        >
          <h2 id="related-heading" className="t-title text-2xl">
            Keep reading
          </h2>
          <ul className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {post.related.map((r) => (
              <li key={r.handle}>
                <PostCard post={r} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
