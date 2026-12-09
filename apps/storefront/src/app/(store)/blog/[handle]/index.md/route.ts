import { BRAND, blogBlocksToMarkdown, type StorefrontBlogPost } from '@repo/contracts';
import {
  articleReadingMinutes,
  articleWordCount,
  findMarketingArticle,
} from '@/components/landing/blog-data';
import { ARTICLE_DIAGRAMS } from '@/components/landing/blog-diagrams';
import { isNotFound, requestHost, sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

export const dynamic = 'force-dynamic';

/**
 * A blog post as Markdown: the clean, chrome-free copy AI assistants and agents prefer to read
 * (linked from the article's <link rel="alternate" type="text/markdown">).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ handle: string }> },
): Promise<Response> {
  await ensurePlanFacts();
  const { handle } = await params;
  const shop = await getShop();
  if (!shop && isRootHost(await requestHost())) {
    const article = findMarketingArticle(handle);
    if (!article) return new Response('Not found', { status: 404 });
    const origin = siteUrl();
    const url = `${origin}/blog/${article.slug}`;
    const lines = [
      `# ${article.title}`,
      `> ${article.summary}`,
      `By [${BRAND.name}](${origin}/about)`,
      ...(article.updatedAt.slice(0, 10) !== article.publishedAt.slice(0, 10)
        ? [`Updated ${article.updatedAt.slice(0, 10)}`]
        : []),
      `*Published ${article.publishedAt.slice(0, 10)} · ${articleReadingMinutes(article)} min read · ${articleWordCount(article)} words*`,
      `Source: ${url}`,
      `![${article.title}](${origin}/media/marketing/${article.photo}.webp)`,
      '## Key takeaways',
      ...article.takeaways.map((item) => `- ${item}`),
      ...article.sections.flatMap((section) => [
        `## ${section.title}`,
        ...section.paragraphs,
        ...(ARTICLE_DIAGRAMS[article.slug]?.section === section.id
          ? [
              `**${ARTICLE_DIAGRAMS[article.slug]!.flow.title}:**`,
              ARTICLE_DIAGRAMS[article.slug]!.flow.steps.map(
                (s, i) => `${i + 1}. ${s.label}${s.detail ? `: ${s.detail}` : ''}`,
              ).join('\n'),
            ]
          : []),
        ...(section.checklist ?? []).map((item) => `- ${item}`),
        ...(section.table
          ? [
              `### ${section.table.caption}`,
              `| ${section.table.columns.join(' | ')} |`,
              `| ${section.table.columns.map(() => '---').join(' | ')} |`,
              ...section.table.rows.map((row) => `| ${row.join(' | ')} |`),
            ]
          : []),
        ...(section.links ?? []).map(
          (link) =>
            `- [${link.label}](${link.href.startsWith('http') ? link.href : `${origin}${link.href}`})`,
        ),
      ]),
      ...(article.faqs.length
        ? [
            '## Frequently asked questions',
            ...article.faqs.flatMap((faq) => [`### ${faq.q}`, faq.a]),
          ]
        : []),
      '## Related articles',
      ...article.related.flatMap((slug) => {
        const related = findMarketingArticle(slug);
        return related ? [`- [${related.title}](${origin}/blog/${related.slug})`] : [];
      }),
    ];
    return new Response(`${lines.join('\n\n')}\n`, {
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'cache-control': 'public, max-age=300',
        link: `<${url}>; rel="canonical"`,
      },
    });
  }
  if (!shop || shop.locked) return new Response('Not found', { status: 404 });
  let post: StorefrontBlogPost;
  try {
    post = await sf<StorefrontBlogPost>(`/blog/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (isNotFound(error)) return new Response('Not found', { status: 404 });
    throw error;
  }
  const origin = await storeOrigin();
  const url = `${origin}/blog/${post.handle}`;
  const meta = [
    post.author ? `By ${post.author}` : null,
    `Published ${post.publishedAt.slice(0, 10)}`,
    post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10)
      ? `updated ${post.updatedAt.slice(0, 10)}`
      : null,
    `${post.readingMinutes} min read`,
  ]
    .filter(Boolean)
    .join(' · ');
  const body = post.blocks.length
    ? blogBlocksToMarkdown(post.blocks, (p) => `${origin}${p}`)
    : post.body;
  const text = [
    `# ${post.title}`,
    post.excerpt ? `> ${post.excerpt}` : null,
    `*${meta}*${shop ? ` · ${shop.name}` : ''} · Source: ${url}`,
    post.coverImageUrl ? `![${post.coverImageAlt}](${post.coverImageUrl})` : null,
    body,
    post.tags.length ? `Tags: ${post.tags.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join('\n\n');
  return new Response(`${text}\n`, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300',
      link: `<${url}>; rel="canonical"`,
      ...(post.noindex ? { 'x-robots-tag': 'noindex' } : {}),
    },
  });
}
