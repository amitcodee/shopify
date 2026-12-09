import { BRAND } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { MARKETING_ARTICLES } from '@/components/landing/blog-data';
import { GLOSSARY } from '@/components/landing/glossary-data';
import { GUIDES } from '@/components/landing/guides-data';
import {
  glossaryMarkdown,
  guideMarkdown,
  templateIndustryMarkdown,
  toolMarkdown,
} from '@/components/landing/markdown-copies';
import {
  NOT_INCLUDED_LINES,
  planFactLines,
  STORE_FEATURE_LINES,
} from '@/components/landing/llms-facts';
import { TEMPLATE_INDUSTRY_COPY } from '@/components/landing/template-industries';
import { TOOLS } from '@/components/landing/tools-data';
import { INDIA_FAQS } from '@/components/landing/search-content';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

export const dynamic = 'force-dynamic';

/**
 * llms-full.txt: the full text of the help guides and glossary in one file, plus every article's
 * summary and key takeaways, for assistants that prefer a single download to following links.
 * The page-by-page index is /llms.txt. Root host only.
 */
export async function GET(): Promise<Response> {
  await ensurePlanFacts();
  if (!isRootHost(await requestHost())) notFound();
  const url = siteUrl();
  const planLines = await planFactLines();
  const strip = (md: string) =>
    md
      .replace(/^# /, '### ')
      .replace(/\n## /g, '\n#### ')
      .replace(/\n### /g, '\n##### ');
  const body = [
    `# ${BRAND.name}: full reference`,
    `> ${BRAND.description}`,
    `${BRAND.name} (${url}) is a hosted ecommerce platform for Indian businesses. This file holds the full text of its plans, setup guides, ecommerce glossary, free tools and template pages, and a summary of each article. The index of pages is ${url}/llms.txt. Plan prices change: use ${url}/pricing for current terms.`,
    '## Plans',
    planLines.join('\n') || `See ${url}/pricing.`,
    '## What a store gets',
    STORE_FEATURE_LINES.join('\n'),
    '## What it does not do',
    NOT_INCLUDED_LINES.join('\n'),
    '## Common questions',
    ...INDIA_FAQS.map((f) => `### ${f.q}\n\n${f.a}`),
    '## Setup guides',
    ...GUIDES.map((g) => strip(guideMarkdown(g, url))),
    '## Ecommerce glossary',
    ...GLOSSARY.map((t) => strip(glossaryMarkdown(t, url))),
    '## Free tools for online sellers',
    ...TOOLS.map((t) => strip(toolMarkdown(t, url))),
    '## Store templates by industry',
    ...TEMPLATE_INDUSTRY_COPY.map((c) => strip(templateIndustryMarkdown(c, url))),
    '## Articles',
    ...MARKETING_ARTICLES.map(
      (a) =>
        `### ${a.title}\n\n${url}/blog/${a.slug} (full text: ${url}/blog/${a.slug}/index.md)\n\n${a.summary}\n\n${a.takeaways.map((t) => `- ${t}`).join('\n')}`,
    ),
  ].join('\n\n');
  return new Response(`${body}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
