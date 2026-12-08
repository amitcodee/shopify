import { BRAND } from '@repo/contracts';
import { findGuide } from '@/components/landing/guides-data';
import { guideExtras } from '@/components/landing/guides-seo';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/**
 * A guide as Markdown, the chrome-free copy AI assistants prefer (linked from the guide's
 * <link rel="alternate" type="text/markdown"> and from llms.txt). Root host only.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const guide = findGuide((await params).slug);
  if (!guide || !isRootHost(await requestHost())) {
    return new Response('Not found', { status: 404 });
  }
  const extras = guideExtras(guide.slug);
  const origin = siteUrl();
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
  return new Response(`${lines.join('\n\n')}\n`, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300',
      link: `<${url}>; rel="canonical"`,
    },
  });
}
