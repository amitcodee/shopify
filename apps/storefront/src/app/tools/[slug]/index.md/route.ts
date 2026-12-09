import { markdownResponse, toolMarkdown } from '@/components/landing/markdown-copies';
import { findTool } from '@/components/landing/tools-data';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/** A free tool page as Markdown, for AI assistants (linked from llms.txt). Root host only. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const tool = findTool((await params).slug);
  if (!tool || !isRootHost(await requestHost())) {
    return new Response('Not found', { status: 404 });
  }
  const origin = siteUrl();
  return markdownResponse(toolMarkdown(tool, origin), `${origin}/tools/${tool.slug}`);
}
