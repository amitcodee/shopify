import { blogBlocksToMarkdown, type StorefrontBlogPost } from '@repo/contracts';
import { isNotFound, sf } from '@/lib/api';
import { getShop, storeOrigin } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/**
 * A blog post as Markdown: the clean, chrome-free copy AI assistants and agents prefer to read
 * (linked from the article's <link rel="alternate" type="text/markdown">).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ handle: string }> },
): Promise<Response> {
  const { handle } = await params;
  let post: StorefrontBlogPost;
  try {
    post = await sf<StorefrontBlogPost>(`/blog/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (isNotFound(error)) return new Response('Not found', { status: 404 });
    throw error;
  }
  const [shop, origin] = await Promise.all([getShop(), storeOrigin()]);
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
