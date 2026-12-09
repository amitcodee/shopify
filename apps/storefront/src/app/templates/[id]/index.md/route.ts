import { markdownResponse, templateIndustryMarkdown } from '@/components/landing/markdown-copies';
import { findTemplateIndustry } from '@/components/landing/template-industries';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/**
 * An industry template hub as Markdown, for AI assistants. Single designs have no copy: they
 * are near-duplicates and noindex. Root host only.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const copy = findTemplateIndustry((await params).id);
  if (!copy || !isRootHost(await requestHost())) {
    return new Response('Not found', { status: 404 });
  }
  const origin = siteUrl();
  return markdownResponse(templateIndustryMarkdown(copy, origin), `${origin}/templates/${copy.id}`);
}
