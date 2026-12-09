import { BRAND } from '@repo/contracts';
import { findGlossaryTerm, type GlossaryTerm, termQuestion } from './glossary-data';
import type { Guide } from './guides-data';
import { guideExtras } from './guides-seo';

/**
 * Markdown copies of marketing content for AI assistants: one function per content type, used by
 * the per-page index.md routes and by /llms-full.txt so both always say the same thing.
 */

export function guideMarkdown(guide: Guide, origin: string): string {
  const extras = guideExtras(guide.slug);
  const url = `${origin}/guides/${guide.slug}`;
  const lines = [
    `# ${extras?.seoTitle ?? guide.title}`,
    `> ${extras?.seoDescription ?? guide.summary}`,
    `By [${BRAND.name}](${origin}/about) · In the admin: ${guide.where}${extras ? ` · About ${extras.minutes} minutes` : ''}`,
    `Source: ${url}`,
    guide.intro,
    ...(extras
      ? [
          `## ${extras.flow.title}`,
          extras.flow.steps
            .map((s, i) => `${i + 1}. ${s.label}${s.detail ? `: ${s.detail}` : ''}`)
            .join('\n'),
        ]
      : []),
    '## Steps',
    ...guide.steps.flatMap((step, i) => [
      `### ${i + 1}. ${step.title}`,
      step.body,
      ...(extras?.shots ?? [])
        .filter((shot) => shot.afterStep === i + 1)
        .map(
          (shot) => `![${shot.alt}](${origin}/media/guides/${shot.file}.webp)\n*${shot.caption}*`,
        ),
    ]),
    ...(guide.tips?.length ? ['## Good to know', ...guide.tips.map((t) => `- ${t}`)] : []),
    ...(extras?.faqs.length
      ? ['## Questions', ...extras.faqs.flatMap((f) => [`### ${f.q}`, f.a])]
      : []),
  ];
  return `${lines.join('\n\n')}\n`;
}

export function glossaryMarkdown(term: GlossaryTerm, origin: string): string {
  const url = `${origin}/glossary/${term.slug}`;
  const abs = (href: string) => (href.startsWith('http') ? href : `${origin}${href}`);
  const lines = [
    `# ${termQuestion(term)}`,
    `> ${term.definition}`,
    ...(term.aka?.length ? [`Also called: ${term.aka.join(', ')}`] : []),
    `From the [${BRAND.name} ecommerce glossary](${origin}/glossary) · Source: ${url}`,
    ...term.body,
    ...(term.inProduct ? [`## In ${BRAND.name}`, term.inProduct] : []),
    ...(term.links.length
      ? ['## Learn more', term.links.map((l) => `- [${l.label}](${abs(l.href)})`).join('\n')]
      : []),
    '## Related terms',
    term.related
      .map(findGlossaryTerm)
      .filter((t) => !!t)
      .map((t) => `- [${t.term}](${origin}/glossary/${t.slug}/index.md)`)
      .join('\n'),
  ];
  return `${lines.join('\n\n')}\n`;
}

export function markdownResponse(body: string, canonical: string): Response {
  return new Response(body, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300',
      link: `<${canonical}>; rel="canonical"`,
    },
  });
}
