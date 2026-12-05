import {
  type BlogBlock,
  formatMoney,
  headingIds,
  parseInline,
  type StorefrontProduct,
  youtubeId,
} from '@repo/contracts';
import Link from 'next/link';
import { isNotFound, sf } from '@/lib/api';

/**
 * Renders a blog article from its data-only blocks. Text goes through `parseInline` (bold,
 * italic, checked links); nothing a merchant writes is ever interpreted as HTML.
 */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((n, i) => {
        if (n.kind === 'bold') return <strong key={i}>{n.text}</strong>;
        if (n.kind === 'italic') return <em key={i}>{n.text}</em>;
        if (n.kind === 'link') {
          const external = n.href.startsWith('https://');
          return external ? (
            <a key={i} href={n.href} rel="noopener noreferrer" className="article-link">
              {n.text}
            </a>
          ) : (
            <Link key={i} href={n.href} className="article-link">
              {n.text}
            </Link>
          );
        }
        return <span key={i}>{n.text}</span>;
      })}
    </>
  );
}

const CALLOUT_TONE = {
  tip: { label: 'Tip', cls: 'border-emerald-300 bg-emerald-50 text-emerald-950' },
  note: { label: 'Note', cls: 'border-sky-300 bg-sky-50 text-sky-950' },
  warning: { label: 'Heads up', cls: 'border-amber-300 bg-amber-50 text-amber-950' },
} as const;

async function loadProducts(blocks: readonly BlogBlock[]) {
  const handles = [
    ...new Set(blocks.flatMap((b) => (b.type === 'product' && b.handle ? [b.handle] : []))),
  ].slice(0, 12);
  const entries = await Promise.all(
    handles.map(async (h) => {
      try {
        return [h, await sf<StorefrontProduct>(`/products/${encodeURIComponent(h)}`)] as const;
      } catch (error) {
        if (isNotFound(error)) return [h, null] as const;
        throw error;
      }
    }),
  );
  return new Map(entries);
}

export type TocEntry = { id: string; text: string; level: 2 | 3 };

export function tableOfContents(blocks: readonly BlogBlock[]): TocEntry[] {
  const ids = headingIds(blocks);
  return blocks.flatMap((b) =>
    b.type === 'heading' && ids.has(b.id)
      ? [{ id: ids.get(b.id)!, text: b.text, level: b.level }]
      : [],
  );
}

export async function ArticleBody({
  blocks,
  currency,
}: {
  blocks: readonly BlogBlock[];
  currency: string;
}) {
  const ids = headingIds(blocks);
  const products = await loadProducts(blocks);

  return (
    <div className="article-body">
      {blocks.map((b) => {
        switch (b.type) {
          case 'paragraph':
            return b.text ? (
              <p key={b.id} className="whitespace-pre-line">
                <Inline text={b.text} />
              </p>
            ) : null;
          case 'heading': {
            if (!b.text) return null;
            const Tag = b.level === 2 ? 'h2' : 'h3';
            return (
              <Tag key={b.id} id={ids.get(b.id)} className="scroll-mt-24">
                {b.text}
              </Tag>
            );
          }
          case 'list': {
            const items = b.items.filter(Boolean);
            if (!items.length) return null;
            const Tag = b.style === 'number' ? 'ol' : 'ul';
            return (
              <Tag key={b.id}>
                {items.map((item, i) => (
                  <li key={i}>
                    <Inline text={item} />
                  </li>
                ))}
              </Tag>
            );
          }
          case 'takeaways': {
            const items = b.items.filter(Boolean);
            if (!items.length) return null;
            return (
              <aside
                key={b.id}
                aria-label={b.title || 'Key takeaways'}
                className="not-prose my-8 rounded-2xl border border-zinc-900/10 bg-zinc-50 p-6 sm:p-7"
                data-takeaways
              >
                <p className="eyebrow text-zinc-500">{b.title || 'Key takeaways'}</p>
                <ul className="mt-3 space-y-2.5">
                  {items.map((item, i) => (
                    <li key={i} className="flex gap-3 leading-relaxed text-zinc-800">
                      <span
                        aria-hidden="true"
                        className="mt-[0.6em] h-1.5 w-1.5 flex-none rounded-full bg-zinc-900"
                      />
                      <span>
                        <Inline text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            );
          }
          case 'quote':
            return b.text ? (
              <figure key={b.id} className="not-prose my-8 border-l-2 border-zinc-900 pl-6">
                <blockquote className="t-title text-xl leading-relaxed text-zinc-900 sm:text-2xl">
                  <Inline text={b.text} />
                </blockquote>
                {b.cite ? (
                  <figcaption className="mt-3 text-sm text-zinc-500">— {b.cite}</figcaption>
                ) : null}
              </figure>
            ) : null;
          case 'image':
            return b.url ? (
              <figure key={b.id} className="not-prose my-8">
                {/* eslint-disable-next-line @next/next/no-img-element -- merchant uploads, any size */}
                <img
                  src={b.url}
                  alt={b.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full rounded-xl bg-zinc-100"
                />
                {b.caption ? (
                  <figcaption className="mt-2 text-center text-sm text-zinc-500">
                    {b.caption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null;
          case 'callout': {
            if (!b.text) return null;
            const tone = CALLOUT_TONE[b.tone];
            return (
              <aside
                key={b.id}
                className={`not-prose my-7 rounded-xl border-l-4 px-5 py-4 leading-relaxed ${tone.cls}`}
              >
                <strong className="mr-1">{tone.label}:</strong>
                <Inline text={b.text} />
              </aside>
            );
          }
          case 'faq': {
            const items = b.items.filter((i) => i.question && i.answer);
            if (!items.length) return null;
            return (
              <section
                key={b.id}
                className="not-prose my-10"
                aria-label="Frequently asked questions"
              >
                <div className="divide-y divide-zinc-200 border-y border-zinc-200">
                  {items.map((item, i) => (
                    <details key={i} className="group py-4" open={i === 0}>
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-lg font-medium text-zinc-900">
                        <h3 className="text-[1.0625rem] font-medium">{item.question}</h3>
                        <span
                          aria-hidden="true"
                          className="mt-0.5 text-zinc-400 transition group-open:rotate-45"
                        >
                          +
                        </span>
                      </summary>
                      <p className="mt-3 leading-relaxed whitespace-pre-line text-zinc-700">
                        <Inline text={item.answer} />
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            );
          }
          case 'table': {
            const [head, ...rows] = b.rows;
            if (!head) return null;
            return (
              <div key={b.id} className="not-prose my-8 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  {b.caption ? (
                    <caption className="mb-2 text-left text-sm text-zinc-500">{b.caption}</caption>
                  ) : null}
                  <thead>
                    <tr>
                      {head.map((c, i) => (
                        <th
                          key={i}
                          scope="col"
                          className="border-b-2 border-zinc-900 px-3 py-2 font-semibold text-zinc-900"
                        >
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, ri) => (
                      <tr key={ri} className="border-b border-zinc-200">
                        {r.map((c, ci) =>
                          ci === 0 ? (
                            <th
                              key={ci}
                              scope="row"
                              className="px-3 py-2 font-medium text-zinc-900"
                            >
                              {c}
                            </th>
                          ) : (
                            <td key={ci} className="px-3 py-2 text-zinc-700">
                              {c}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          case 'product': {
            const product = b.handle ? products.get(b.handle) : null;
            if (!product) return null;
            const image = product.images[0];
            const price = Math.min(...product.variants.map((v) => v.price));
            return (
              <Link
                key={b.id}
                href={`/products/${product.handle}`}
                className="not-prose group my-8 flex items-center gap-5 rounded-2xl border border-zinc-200 p-4 transition hover:border-zinc-400"
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- catalog image
                  <img
                    src={image.renditions?.[0]?.url ?? image.url}
                    alt={image.alt || product.title}
                    loading="lazy"
                    className="h-24 w-24 flex-none rounded-xl bg-zinc-100 object-cover"
                  />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="eyebrow block text-zinc-500">Shop the story</span>
                  <span className="mt-1 block truncate text-lg font-medium text-zinc-900 group-hover:underline">
                    {product.title}
                  </span>
                  {Number.isFinite(price) ? (
                    <span className="mt-1 block text-zinc-600">
                      {product.variants.length > 1 ? 'From ' : ''}
                      {formatMoney(price, currency)}
                    </span>
                  ) : null}
                </span>
                <span
                  aria-hidden="true"
                  className="text-zinc-400 transition group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            );
          }
          case 'video': {
            const vid = youtubeId(b.url);
            if (!vid) return null;
            return (
              <figure key={b.id} className="not-prose my-8">
                <div className="aspect-video overflow-hidden rounded-xl bg-zinc-900">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${vid}`}
                    title={b.title || 'Video'}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="h-full w-full"
                  />
                </div>
                {b.title ? (
                  <figcaption className="mt-2 text-center text-sm text-zinc-500">
                    {b.title}
                  </figcaption>
                ) : null}
              </figure>
            );
          }
          case 'button':
            return b.label && b.link ? (
              <p key={b.id} className="not-prose my-8">
                {b.link.startsWith('/') ? (
                  <Link href={b.link} className="btn min-h-12 px-8 py-3 text-sm">
                    {b.label}
                  </Link>
                ) : (
                  <a
                    href={b.link}
                    rel="noopener noreferrer"
                    className="btn min-h-12 px-8 py-3 text-sm"
                  >
                    {b.label}
                  </a>
                )}
              </p>
            ) : null;
          case 'divider':
            return <hr key={b.id} className="my-10 border-zinc-200" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
