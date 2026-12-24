/* eslint-disable @next/next/no-html-link-for-pages -- marketing routes use full page loads in the root-host router. */
import { articleToolLinks } from './article-tools';
import type { ReactNode } from 'react';
import { BRAND } from '@repo/contracts';
import {
  articleReadingMinutes,
  articleWordCount,
  MARKETING_ARTICLES,
  type MarketingArticle,
} from './blog-data';
import { Photo } from './photos';
import { jsonLd, siteUrl } from '@/lib/seo';
import { ARTICLE_DIAGRAMS } from './blog-diagrams';
import { FlowDiagram } from './flow-diagram';
import { createGlossaryLinker } from './glossary-links';

const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

function ArticleLink({
  href,
  children,
  onDark = false,
}: {
  href: string;
  children: ReactNode;
  /** On the inverted (bg-mk-fg) panel, where the accent green lacks contrast. */
  onDark?: boolean;
}) {
  const external = href.startsWith('https://') || href.startsWith('http://');
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className={
        onDark
          ? 'font-medium text-mk-bg underline decoration-mk-bg/50 underline-offset-4 hover:decoration-mk-bg'
          : 'font-medium text-mk-accent underline decoration-mk-accent/40 underline-offset-4 hover:decoration-mk-accent'
      }
    >
      {children}
    </a>
  );
}

export function MarketingBlogIndex() {
  const origin = siteUrl();
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${origin}/blog#blog`,
    name: `${BRAND.name} Blog`,
    url: `${origin}/blog`,
    publisher: { '@type': 'Organization', name: BRAND.name, url: origin },
    blogPost: MARKETING_ARTICLES.map((article) => ({
      '@type': 'BlogPosting',
      headline: article.title,
      url: `${origin}/blog/${article.slug}`,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      author: {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        url: `${origin}/about`,
      },
      image: `${origin}/media/marketing/${article.photo}.webp`,
      description: article.description,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-20 xl:px-[5.5rem]">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-mk-accent uppercase">
            Make E Shop journal
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.04em] text-mk-fg sm:text-6xl">
            Practical guides to building and growing an online store
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-mk-muted">
            Clear, useful advice for ecommerce businesses in India, from launching and payments to
            search visibility and better store experiences.
          </p>
        </header>

        <nav
          aria-label="Choose a starting point"
          className="mt-8 flex flex-wrap gap-3 text-sm font-medium text-mk-accent"
        >
          <a
            href="/blog/what-is-make-e-shop"
            className="rounded-full border border-mk-line px-4 py-2 hover:bg-mk-surface"
          >
            New to Make E Shop?
          </a>
          <a
            href="/blog/start-online-store-india"
            className="rounded-full border border-mk-line px-4 py-2 hover:bg-mk-surface"
          >
            Plan your store launch
          </a>
          <a
            href="/blog/ecommerce-seo-checklist-india"
            className="rounded-full border border-mk-line px-4 py-2 hover:bg-mk-surface"
          >
            Improve search visibility
          </a>
        </nav>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MARKETING_ARTICLES.map((article) => (
            <li key={article.slug}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-mk-line bg-mk-bg transition hover:-translate-y-1 hover:shadow-[0_20px_50px_-25px_rgb(0_0_0/0.25)]">
                <a
                  href={`/blog/${article.slug}`}
                  aria-hidden="true"
                  tabIndex={-1}
                  className="block overflow-hidden"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-mk-subtle">
                    <Photo
                      name={article.photo}
                      alt=""
                      className="transition duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </a>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-xs font-semibold tracking-[0.12em] text-mk-accent uppercase">
                    {article.category}
                  </p>
                  <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight tracking-[-0.025em] text-mk-fg">
                    <a href={`/blog/${article.slug}`} className="hover:underline">
                      {article.title}
                    </a>
                  </h2>
                  <p className="mt-3 flex-1 text-sm leading-6 text-mk-muted">
                    {article.description}
                  </p>
                  <p className="mt-5 text-xs text-mk-dim">
                    <time dateTime={article.publishedAt}>{dateLabel(article.publishedAt)}</time>
                    <span aria-hidden="true"> · </span>
                    {articleReadingMinutes(article)} min read
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function MarketingBlogArticle({ article }: { article: MarketingArticle }) {
  const toolLinks = articleToolLinks(article);
  const diagram = ARTICLE_DIAGRAMS[article.slug];
  const linkTerms = createGlossaryLinker();
  const origin = siteUrl();
  const path = `/blog/${article.slug}`;
  const url = `${origin}${path}`;
  const schema = [
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      mainEntityOfPage: url,
      headline: article.title,
      description: article.description,
      image: [`${origin}/media/marketing/${article.photo}.webp`],
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      wordCount: articleWordCount(article),
      timeRequired: `PT${articleReadingMinutes(article)}M`,
      inLanguage: 'en-IN',
      articleSection: article.category,
      abstract: article.summary,
      author: {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BRAND.name,
        url: `${origin}/about`,
      },
      publisher: { '@type': 'Organization', name: BRAND.name, url: origin },
      isPartOf: { '@type': 'Blog', '@id': `${origin}/blog#blog` },
    },
    ...(article.faqs.length
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: article.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.q,
              acceptedAnswer: { '@type': 'Answer', text: faq.a },
            })),
          },
        ]
      : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({ '@context': 'https://schema.org', '@graph': schema }),
        }}
      />
      <article className="mx-auto max-w-[90rem] px-5 py-12 sm:px-8 sm:py-16 xl:px-[5.5rem]">
        <nav aria-label="Breadcrumb" className="text-sm text-mk-muted">
          <a href="/" className="hover:text-mk-fg hover:underline">
            Home
          </a>
          <span aria-hidden="true"> / </span>
          <a href="/blog" className="hover:text-mk-fg hover:underline">
            Journal
          </a>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{article.title}</span>
        </nav>

        <header className="mx-auto mt-8 max-w-4xl text-center">
          <p className="text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">
            {article.category}
          </p>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.04em] text-mk-fg sm:text-6xl">
            {article.title}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-mk-muted">
            {article.summary}
          </p>
          <p className="mt-6 text-sm text-mk-dim">
            By{' '}
            <a href="/about" rel="author" className="underline underline-offset-4 hover:text-mk-fg">
              {BRAND.name}
            </a>
            <span aria-hidden="true"> · </span>
            <time dateTime={article.publishedAt}>{dateLabel(article.publishedAt)}</time>
            <span aria-hidden="true"> · </span>
            {articleReadingMinutes(article)} min read
          </p>
          {article.updatedAt.slice(0, 10) !== article.publishedAt.slice(0, 10) ? (
            <p className="mt-2 text-sm text-mk-dim">
              Updated <time dateTime={article.updatedAt}>{dateLabel(article.updatedAt)}</time>
            </p>
          ) : null}
        </header>

        <div className="mx-auto mt-10 aspect-[16/8] max-w-5xl overflow-hidden rounded-2xl bg-mk-subtle sm:mt-14">
          <Photo name={article.photo} priority />
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
          <div className="min-w-0 max-w-3xl">
            <section
              aria-labelledby="key-takeaways"
              className="rounded-2xl bg-mk-surface p-6 sm:p-8"
            >
              <h2
                id="key-takeaways"
                className="font-[family-name:var(--font-display)] text-2xl font-semibold text-mk-fg"
              >
                Key takeaways
              </h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-mk-muted">
                {article.takeaways.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <div className="mt-10 space-y-10">
              {article.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.025em] text-mk-fg sm:text-3xl">
                    {section.title}
                  </h2>
                  <div className="mt-4 space-y-4 text-base leading-8 text-mk-muted">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{linkTerms(paragraph)}</p>
                    ))}
                  </div>
                  {diagram && diagram.section === section.id ? (
                    <div className="mt-6">
                      <FlowDiagram flow={diagram.flow} id={`flow-${section.id}`} />
                    </div>
                  ) : null}
                  {section.checklist ? (
                    <ul className="mt-5 list-disc space-y-2 pl-5 text-base leading-7 text-mk-muted">
                      {section.checklist.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                  {section.table ? (
                    <div className="mt-6 overflow-x-auto rounded-xl border border-mk-line">
                      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                        <caption className="bg-mk-surface px-4 py-3 text-left font-semibold text-mk-fg">
                          {section.table.caption}
                        </caption>
                        <thead className="bg-mk-subtle text-mk-fg">
                          <tr>
                            {section.table.columns.map((column) => (
                              <th key={column} scope="col" className="px-4 py-3 font-semibold">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {section.table.rows.map((row) => (
                            <tr key={row.join('|')} className="border-t border-mk-line">
                              {row.map((cell, index) =>
                                index === 0 ? (
                                  <th
                                    key={cell}
                                    scope="row"
                                    className="px-4 py-3 font-medium text-mk-fg"
                                  >
                                    {cell}
                                  </th>
                                ) : (
                                  <td key={`${index}-${cell}`} className="px-4 py-3 text-mk-muted">
                                    {cell}
                                  </td>
                                ),
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                  {section.links?.length ? (
                    <ul className="mt-5 space-y-2 text-sm">
                      {section.links.map((link) => (
                        <li key={link.href}>
                          <ArticleLink href={link.href}>{link.label}</ArticleLink>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </div>

            {article.faqs.length ? (
              <section
                id="faq"
                aria-labelledby="faq-title"
                className="mt-14 border-t border-mk-line pt-10"
              >
                <h2
                  id="faq-title"
                  className="font-[family-name:var(--font-display)] text-3xl font-semibold text-mk-fg"
                >
                  Frequently asked questions
                </h2>
                <div className="mt-5 divide-y divide-mk-line">
                  {article.faqs.map((faq) => (
                    <details key={faq.q} className="group py-4">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-mk-fg [&::-webkit-details-marker]:hidden">
                        {faq.q}
                        <span aria-hidden="true" className="text-mk-accent group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="mt-3 leading-7 text-mk-muted">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}

            {toolLinks.tools.length || toolLinks.templates ? (
              <section
                aria-labelledby="free-tools"
                className="mt-14 rounded-2xl bg-mk-subtle p-6 ring-1 ring-mk-line sm:p-8"
              >
                <h2 id="free-tools" className="text-lg font-semibold text-mk-fg">
                  {toolLinks.tools.length ? 'Free tools for this' : 'Store designs for this'}
                </h2>
                <ul className="mt-4 space-y-4">
                  {toolLinks.tools.map((tool) => (
                    <li key={tool.href}>
                      <a href={tool.href} className="font-semibold text-mk-accent hover:underline">
                        {tool.label} →
                      </a>
                      <p className="mt-1 text-sm leading-6 text-mk-muted">{tool.description}</p>
                    </li>
                  ))}
                  {toolLinks.templates ? (
                    <li>
                      <a
                        href={toolLinks.templates.href}
                        className="font-semibold text-mk-accent hover:underline"
                      >
                        {toolLinks.templates.label} →
                      </a>
                      <p className="mt-1 text-sm leading-6 text-mk-muted">
                        Free and premium designs made for this kind of store. Preview any of them.
                      </p>
                    </li>
                  ) : null}
                </ul>
              </section>
            ) : null}

            <div className="mt-14 rounded-2xl bg-mk-fg p-7 text-mk-bg sm:p-9">
              <p className="text-sm leading-6 text-mk-bg/75">
                Make E Shop brings storefront, catalog and order tools together for Indian
                businesses. Review the product details and current plans to see whether it fits your
                workflow.
              </p>
              <ArticleLink href={article.cta.href} onDark>
                {article.cta.label}
              </ArticleLink>
            </div>
          </div>

          <aside className="order-first lg:order-last">
            <nav aria-label="On this page" className="lg:sticky lg:top-24">
              <p className="text-xs font-semibold tracking-[0.12em] text-mk-dim uppercase">
                On this page
              </p>
              <ol className="mt-3 space-y-2 border-l border-mk-line text-sm">
                {article.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="-ml-px block border-l border-transparent py-1 pl-4 text-mk-muted hover:border-mk-accent hover:text-mk-fg"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
                {article.faqs.length ? (
                  <li>
                    <a
                      href="#faq"
                      className="-ml-px block border-l border-transparent py-1 pl-4 text-mk-muted hover:border-mk-accent hover:text-mk-fg"
                    >
                      FAQs
                    </a>
                  </li>
                ) : null}
              </ol>
            </nav>
          </aside>
        </div>

        <section
          aria-labelledby="related-title"
          className="mx-auto mt-20 max-w-5xl border-t border-mk-line pt-12"
        >
          <h2
            id="related-title"
            className="font-[family-name:var(--font-display)] text-3xl font-semibold text-mk-fg"
          >
            More practical guides
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {article.related.map((slug) => {
              const related = MARKETING_ARTICLES.find((candidate) => candidate.slug === slug);
              return related ? (
                <li key={slug} className="rounded-xl border border-mk-line p-5">
                  <p className="text-xs font-semibold tracking-wide text-mk-accent uppercase">
                    {related.category}
                  </p>
                  <a
                    href={`/blog/${related.slug}`}
                    className="mt-2 block font-semibold leading-6 text-mk-fg hover:underline"
                  >
                    {related.title}
                  </a>
                </li>
              ) : null;
            })}
          </ul>
          <a
            href="/blog"
            className="mt-7 inline-block text-sm font-semibold text-mk-accent hover:underline"
          >
            Browse all articles
          </a>
        </section>
      </article>
    </>
  );
}
