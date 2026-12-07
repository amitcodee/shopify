import { z } from 'zod';
import { blockLink, youtubeLink } from './blocks.js';

/**
 * Blog articles are built from blocks, like the theme editor: data only (text, enums, checked
 * links, uploaded images), never HTML. Text fields allow a tiny inline syntax, rendered by
 * `parseInline`: **bold**, *italic* and [a link](/path or https://...).
 *
 * The block set is chosen for search and answer engines as much as for readers: headings make
 * the outline and table of contents, a "key takeaways" list gives AI overviews a ready summary,
 * FAQ items become FAQPage structured data, and tables hold comparisons that answer engines
 * like to quote.
 */
export const BLOG_BLOCK_TYPES = [
  'paragraph',
  'heading',
  'list',
  'takeaways',
  'quote',
  'image',
  'callout',
  'faq',
  'table',
  'product',
  'video',
  'button',
  'divider',
] as const;
export type BlogBlockType = (typeof BLOG_BLOCK_TYPES)[number];

export const MAX_BLOG_BLOCKS = 200;

const text = (max: number) => z.string().trim().max(max).default('');
const line = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v.replace(/\s+/g, ' '));

/** An uploaded image or any https image (http allowed for local development). */
export const blogImageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\/[^\s"'<>]+$/i.test(v), 'Upload an image')
  .default('');

const id = z.string().regex(/^[a-z0-9]{6,12}$/);

export const blogBlockSchema = z.discriminatedUnion('type', [
  z.strictObject({ id, type: z.literal('paragraph'), text: text(5000) }),
  z.strictObject({
    id,
    type: z.literal('heading'),
    level: z.union([z.literal(2), z.literal(3)]).default(2),
    text: line(200).default(''),
  }),
  z.strictObject({
    id,
    type: z.literal('list'),
    style: z.enum(['bullet', 'number']).default('bullet'),
    items: z.array(text(1000)).max(50).default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('takeaways'),
    title: line(100).default('Key takeaways'),
    items: z.array(text(500)).max(10).default([]),
  }),
  z.strictObject({ id, type: z.literal('quote'), text: text(2000), cite: line(200).default('') }),
  z.strictObject({
    id,
    type: z.literal('image'),
    url: blogImageUrl,
    alt: line(200).default(''),
    caption: line(300).default(''),
  }),
  z.strictObject({
    id,
    type: z.literal('callout'),
    tone: z.enum(['tip', 'note', 'warning']).default('tip'),
    text: text(2000),
  }),
  z.strictObject({
    id,
    type: z.literal('faq'),
    items: z
      .array(z.strictObject({ question: line(300).default(''), answer: text(3000) }))
      .max(30)
      .default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('table'),
    caption: line(200).default(''),
    /** First row is the header. */
    rows: z
      .array(z.array(line(300)).max(8))
      .max(40)
      .default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('product'),
    handle: z
      .string()
      .trim()
      .toLowerCase()
      .max(120)
      .regex(/^[a-z0-9-]*$/, 'Pick a product')
      .default(''),
  }),
  z.strictObject({ id, type: z.literal('video'), url: youtubeLink, title: line(200).default('') }),
  z.strictObject({
    id,
    type: z.literal('button'),
    label: line(80).default(''),
    link: blockLink,
  }),
  z.strictObject({ id, type: z.literal('divider') }),
]);
export type BlogBlock = z.output<typeof blogBlockSchema>;
export type BlogBlockInput = z.input<typeof blogBlockSchema>;

export const blogBlocksSchema = z.array(blogBlockSchema).max(MAX_BLOG_BLOCKS).default([]);

/** A fresh block of a type, as the editor inserts it. */
export function newBlogBlock(type: BlogBlockType, blockId: string): BlogBlock {
  const raw: Record<string, unknown> = { id: blockId, type };
  if (type === 'list') raw.items = [''];
  if (type === 'takeaways') raw.items = ['', '', ''];
  if (type === 'faq') raw.items = [{ question: '', answer: '' }];
  if (type === 'table')
    raw.rows = [
      ['', ''],
      ['', ''],
    ];
  return blogBlockSchema.parse(raw);
}

// ── Inline text ────────────────────────────────────────────────────────────────

export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'link'; text: string; href: string };

/** Store paths (/products/x) and https links only: never javascript:, data: or //host. */
export function safeInlineHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)[^\s"'<>]*$/.test(h)) return h;
  if (/^https:\/\/[^\s/"'<>]+\.[^\s"'<>]+$/i.test(h)) return h;
  return null;
}

const INLINE = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]{1,200})\]\(([^)\s]{1,500})\)/g;

/** Splits text into plain, bold, italic and link runs. Unsafe links stay as plain text. */
export function parseInline(input: string): InlineNode[] {
  const out: InlineNode[] = [];
  let last = 0;
  for (const m of input.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: 'text', text: input.slice(last, at) });
    if (m[1] !== undefined) out.push({ kind: 'bold', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'italic', text: m[2] });
    else {
      const href = safeInlineHref(m[4] ?? '');
      out.push(href ? { kind: 'link', text: m[3] ?? '', href } : { kind: 'text', text: m[0] });
    }
    last = at + m[0].length;
  }
  if (last < input.length) out.push({ kind: 'text', text: input.slice(last) });
  return out;
}

/** Inline text without its markers, for search, word counts and structured data. */
export const inlineToText = (input: string) =>
  parseInline(input)
    .map((n) => n.text)
    .join('');

/** Readable plain text of an article: headings, paragraphs, lists and answers in order. */
export function blogBlocksToText(blocks: readonly BlogBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'paragraph':
      case 'callout':
      case 'quote':
        if (b.text) parts.push(inlineToText(b.text));
        break;
      case 'heading':
        if (b.text) parts.push(b.text);
        break;
      case 'list':
      case 'takeaways':
        parts.push(...b.items.filter(Boolean).map((i) => `- ${inlineToText(i)}`));
        break;
      case 'faq':
        for (const f of b.items) if (f.question) parts.push(f.question, inlineToText(f.answer));
        break;
      case 'table':
        parts.push(...b.rows.map((r) => r.join(' | ')));
        break;
      case 'image':
        if (b.caption) parts.push(b.caption);
        break;
      default:
        break;
    }
  }
  return parts.join('\n\n');
}

export const wordCount = (text: string) => (text.match(/\S+/g) ?? []).length;

/** About 220 words a minute, at least one minute. */
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 220));

/** A URL fragment for a heading: "Why it matters?" → "why-it-matters". */
export function headingSlug(textValue: string): string {
  return (
    inlineToText(textValue)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'section'
  );
}

/** Heading ids that stay unique when two headings share a title. */
export function headingIds(blocks: readonly BlogBlock[]): Map<string, string> {
  const seen = new Map<string, number>();
  const ids = new Map<string, string>();
  for (const b of blocks) {
    if (b.type !== 'heading' || !b.text) continue;
    const base = headingSlug(b.text);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    ids.set(b.id, n === 1 ? base : `${base}-${n}`);
  }
  return ids;
}

// ── SEO and answer-engine readiness ────────────────────────────────────────────

export type SeoCheck = {
  id: string;
  label: string;
  /** search: classic SEO; answer: answer engines and AI overviews (AEO / GEO). */
  group: 'search' | 'answer';
  ok: boolean;
  hint: string;
};

export type SeoInput = {
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  focusKeyword: string;
  handle: string;
  coverImageUrl: string;
  coverImageAlt: string;
  author: string;
  blocks: readonly BlogBlock[];
};

const has = (haystack: string, needle: string) =>
  needle.trim() !== '' && haystack.toLowerCase().includes(needle.trim().toLowerCase());

/**
 * The checklist behind the editor's score. Each check is a concrete, fixable thing that search
 * and answer engines reward; none of them guarantees a ranking.
 */
export function seoChecks(p: SeoInput): SeoCheck[] {
  const text = blogBlocksToText(p.blocks);
  const words = wordCount(text);
  const metaTitle = p.seoTitle || p.title;
  const description = p.seoDescription || p.excerpt;
  const headings = p.blocks.filter((b) => b.type === 'heading' && b.text);
  const firstParagraph = p.blocks.find((b) => b.type === 'paragraph' && b.text);
  const images = p.blocks.filter((b) => b.type === 'image' && b.url);
  const internalLink = /\]\(\/(?!\/)/;
  const links = p.blocks.some(
    (b) =>
      ((b.type === 'paragraph' || b.type === 'callout' || b.type === 'quote') &&
        internalLink.test(b.text)) ||
      ((b.type === 'list' || b.type === 'takeaways') &&
        b.items.some((i) => internalLink.test(i))) ||
      (b.type === 'faq' && b.items.some((i) => internalLink.test(i.answer))) ||
      (b.type === 'product' && b.handle !== '') ||
      (b.type === 'button' && b.link.startsWith('/')),
  );
  const keyword = p.focusKeyword.trim();
  const faqCount = p.blocks
    .filter((b) => b.type === 'faq')
    .reduce((n, b) => n + (b.type === 'faq' ? b.items.filter((i) => i.question).length : 0), 0);
  const questionHeadings = headings.filter((h) => h.type === 'heading' && /\?\s*$/.test(h.text));
  const firstText = firstParagraph?.type === 'paragraph' ? inlineToText(firstParagraph.text) : '';

  return [
    {
      id: 'title-length',
      group: 'search',
      label: 'Search title is 30–60 characters',
      ok: metaTitle.length >= 30 && metaTitle.length <= 60,
      hint: `Now ${metaTitle.length}. Longer titles get cut off in Google results.`,
    },
    {
      id: 'description-length',
      group: 'search',
      label: 'Meta description is 120–160 characters',
      ok: description.length >= 120 && description.length <= 160,
      hint: `Now ${description.length}. This is the grey text under your link in results.`,
    },
    {
      id: 'keyword-set',
      group: 'search',
      label: 'Focus keyword chosen',
      ok: keyword !== '',
      hint: 'The phrase a shopper would type into Google to find this post.',
    },
    {
      id: 'keyword-title',
      group: 'search',
      label: 'Keyword in the search title',
      ok: has(metaTitle, keyword),
      hint: 'Put the focus keyword near the start of the title.',
    },
    {
      id: 'keyword-intro',
      group: 'search',
      label: 'Keyword in the first paragraph',
      ok: has(firstText, keyword),
      hint: 'Mention it naturally in your opening lines.',
    },
    {
      id: 'keyword-url',
      group: 'search',
      label: 'Keyword in the URL',
      ok: keyword !== '' && p.handle.includes(headingSlug(keyword)),
      hint: 'A short handle like /blog/' + (headingSlug(keyword || 'your-keyword') || 'keyword'),
    },
    {
      id: 'length',
      group: 'search',
      label: 'At least 600 words',
      ok: words >= 600,
      hint: `Now ${words} words. In-depth posts rank and get cited more often.`,
    },
    {
      id: 'headings',
      group: 'search',
      label: 'Two or more section headings',
      ok: headings.length >= 2,
      hint: 'Headings build the table of contents and help readers scan.',
    },
    {
      id: 'cover',
      group: 'search',
      label: 'Cover image with alt text',
      ok: p.coverImageUrl !== '' && p.coverImageAlt.trim() !== '',
      hint: 'Shown when the post is shared, and read out by screen readers.',
    },
    {
      id: 'image-alt',
      group: 'search',
      label: 'Every image has alt text',
      ok: images.every((b) => b.type === 'image' && b.alt.trim() !== ''),
      hint: 'Describe what each picture shows.',
    },
    {
      id: 'internal-link',
      group: 'search',
      label: 'Links to a product or page in your store',
      ok: links,
      hint: 'Add a product block or a [link](/products/…) in the text.',
    },
    {
      id: 'direct-answer',
      group: 'answer',
      label: 'Opens with a short, direct answer',
      ok: wordCount(firstText) >= 25 && wordCount(firstText) <= 80,
      hint: 'A 25–80 word first paragraph that answers the question is what AI overviews quote.',
    },
    {
      id: 'takeaways',
      group: 'answer',
      label: 'Key takeaways summary',
      ok: p.blocks.some((b) => b.type === 'takeaways' && b.items.filter(Boolean).length >= 2),
      hint: 'A short bullet summary that ChatGPT, Gemini and Google AI can lift as-is.',
    },
    {
      id: 'faq',
      group: 'answer',
      label: 'FAQ with 3 or more questions',
      ok: faqCount >= 3,
      hint: 'Marked up as FAQ data, so answer engines can match real questions to your answers.',
    },
    {
      id: 'question-headings',
      group: 'answer',
      label: 'A heading phrased as a question',
      ok: questionHeadings.length >= 1,
      hint: 'e.g. “How long does cotton last?” People ask assistants in questions.',
    },
    {
      id: 'structured',
      group: 'answer',
      label: 'A list or comparison table',
      ok: p.blocks.some(
        (b) => (b.type === 'list' && b.items.filter(Boolean).length >= 3) || b.type === 'table',
      ),
      hint: 'Steps and comparisons are the parts assistants cite most.',
    },
    {
      id: 'author',
      group: 'answer',
      label: 'Author named',
      ok: p.author.trim() !== '',
      hint: 'A real person behind the advice builds trust (E-E-A-T).',
    },
  ];
}

/** 0–100: the share of checks that pass. */
export const seoScore = (checks: readonly SeoCheck[]) =>
  checks.length ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0;

// ── Markdown (for AI agents and the /index.md copy of each post) ────────────────

const mdEscapeCell = (v: string) => v.replace(/\|/g, '\\|');

/** Inline text as Markdown: the markers are already Markdown; unsafe links become plain text. */
const inlineMd = (input: string) =>
  parseInline(input)
    .map((n) =>
      n.kind === 'bold'
        ? `**${n.text}**`
        : n.kind === 'italic'
          ? `*${n.text}*`
          : n.kind === 'link'
            ? `[${n.text}](${n.href})`
            : n.text,
    )
    .join('');

/**
 * The article as Markdown. `absolute` turns store paths into full links, since a Markdown copy
 * is read away from the page.
 */
export function blogBlocksToMarkdown(
  blocks: readonly BlogBlock[],
  absolute: (path: string) => string = (p) => p,
): string {
  const abs = (s: string) => s.replace(/\]\((\/[^)]*)\)/g, (_m, p: string) => `](${absolute(p)})`);
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'paragraph':
        if (b.text) out.push(abs(inlineMd(b.text)));
        break;
      case 'heading':
        if (b.text) out.push(`${b.level === 2 ? '##' : '###'} ${b.text}`);
        break;
      case 'list': {
        const items = b.items.filter(Boolean);
        if (items.length)
          out.push(
            items
              .map((i, n) => `${b.style === 'number' ? `${n + 1}.` : '-'} ${abs(inlineMd(i))}`)
              .join('\n'),
          );
        break;
      }
      case 'takeaways': {
        const items = b.items.filter(Boolean);
        if (items.length)
          out.push(
            `**${b.title || 'Key takeaways'}**\n\n${items.map((i) => `- ${abs(inlineMd(i))}`).join('\n')}`,
          );
        break;
      }
      case 'quote':
        if (b.text) out.push(`> ${abs(inlineMd(b.text))}${b.cite ? `\n>\n> — ${b.cite}` : ''}`);
        break;
      case 'callout':
        if (b.text)
          out.push(
            `> **${b.tone === 'warning' ? 'Heads up' : b.tone === 'note' ? 'Note' : 'Tip'}:** ${abs(inlineMd(b.text))}`,
          );
        break;
      case 'image':
        if (b.url) out.push(`![${b.alt}](${b.url})${b.caption ? `\n*${b.caption}*` : ''}`);
        break;
      case 'faq': {
        const items = b.items.filter((i) => i.question && i.answer);
        if (items.length)
          out.push(
            `## Frequently asked questions\n\n${items
              .map((i) => `### ${i.question}\n\n${abs(inlineMd(i.answer))}`)
              .join('\n\n')}`,
          );
        break;
      }
      case 'table': {
        const [head, ...rows] = b.rows;
        if (head) {
          const width = head.length;
          const row = (r: string[]) =>
            `| ${Array.from({ length: width }, (_, i) => mdEscapeCell(r[i] ?? '')).join(' | ')} |`;
          out.push(
            [
              b.caption ? `*${b.caption}*\n` : '',
              row(head),
              `|${' --- |'.repeat(width)}`,
              ...rows.map(row),
            ]
              .filter(Boolean)
              .join('\n'),
          );
        }
        break;
      }
      case 'product':
        if (b.handle) out.push(`[View the product](${absolute(`/products/${b.handle}`)})`);
        break;
      case 'video':
        if (b.url) out.push(`[${b.title || 'Watch the video'}](${b.url})`);
        break;
      case 'button':
        if (b.label && b.link)
          out.push(`[${b.label}](${b.link.startsWith('/') ? absolute(b.link) : b.link})`);
        break;
      case 'divider':
        out.push('---');
        break;
    }
  }
  return out.join('\n\n');
}
