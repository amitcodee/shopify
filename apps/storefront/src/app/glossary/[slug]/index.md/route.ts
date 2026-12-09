import { findGlossaryTerm } from '@/components/landing/glossary-data';
import { glossaryMarkdown, markdownResponse } from '@/components/landing/markdown-copies';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/** A glossary term as Markdown, for AI assistants (linked from the page's text/markdown alternate). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const term = findGlossaryTerm((await params).slug);
  if (!term || !isRootHost(await requestHost())) return new Response('Not found', { status: 404 });
  const origin = siteUrl();
  return markdownResponse(glossaryMarkdown(term, origin), `${origin}/glossary/${term.slug}`);
}
