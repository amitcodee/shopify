import { findGuide } from '@/components/landing/guides-data';
import { guideMarkdown, markdownResponse } from '@/components/landing/markdown-copies';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

export const dynamic = 'force-dynamic';

/**
 * A guide as Markdown, the chrome-free copy AI assistants prefer (linked from the guide's
 * <link rel="alternate" type="text/markdown"> and from llms.txt). Root host only.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  await ensurePlanFacts();
  const guide = findGuide((await params).slug);
  if (!guide || !isRootHost(await requestHost())) {
    return new Response('Not found', { status: 404 });
  }
  const origin = siteUrl();
  return markdownResponse(guideMarkdown(guide, origin), `${origin}/guides/${guide.slug}`);
}
