import {
  type ThemeBlock,
  type ThemeBlockOf,
  type ThemeSettings,
  youtubeId,
} from '@repo/contracts';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import {
  CollectionBlock,
  CollectionListBlock,
  ProductTabsBlock,
  ReviewsBlock,
  VideoGridBlock,
} from './commerce-blocks';
import { Countdown, Slideshow } from './content-block-client';

/** What blocks that show products need from the page. */
export interface BlockContext {
  currency: string;
  theme: ThemeSettings;
}

const RATIO = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
  natural: '',
} as const;

const GRID = {
  '2': 'sm:grid-cols-2',
  '3': 'sm:grid-cols-2 lg:grid-cols-3',
  '4': 'grid-cols-2 lg:grid-cols-4',
} as const;

const MARQUEE_SPEED = { slow: '45s', normal: '28s', fast: '16s' } as const;

/** A homepage content block added in the theme editor, drawn in the store's theme. */
export function ContentBlock({ block, context }: { block: ThemeBlock; context: BlockContext }) {
  switch (block.type) {
    case 'heading': {
      const size =
        block.size === 'xl'
          ? 'text-4xl sm:text-6xl'
          : block.size === 'lg'
            ? 'text-3xl sm:text-5xl'
            : 'text-2xl sm:text-3xl';
      return (
        <section className={`store-section ${alignClass(block.align)}`}>
          {block.eyebrow ? <p className="eyebrow mb-3 text-accent">{block.eyebrow}</p> : null}
          <h2 className={`t-title break-words ${size}`}>{block.text}</h2>
        </section>
      );
    }
    case 'text':
      return (
        <section className={`store-section ${alignClass(block.align)}`}>
          <div
            className={`max-w-3xl space-y-4 text-base leading-relaxed text-zinc-700 sm:text-[1.0625rem] ${
              block.align === 'center' ? 'mx-auto' : ''
            }`}
          >
            {paragraphs(block.text).map((p, i) => (
              <p key={i} className="break-words whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        </section>
      );
    case 'image': {
      if (!block.imageUrl) return null;
      const img = (
        // eslint-disable-next-line @next/next/no-img-element -- merchant upload
        <img
          src={block.imageUrl}
          alt={block.alt}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full rounded-2xl"
        />
      );
      return (
        <figure className={`store-section ${block.width === 'full' ? '' : 'mx-auto max-w-4xl'}`}>
          {block.link ? <SmartLink href={block.link}>{img}</SmartLink> : img}
          {block.caption ? (
            <figcaption className="mt-3 text-center text-sm text-zinc-500">
              {block.caption}
            </figcaption>
          ) : null}
        </figure>
      );
    }
    case 'imageText':
      return (
        <section className="store-section grid items-center gap-8 md:grid-cols-2 md:gap-14">
          <div
            className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface ${
              block.imageSide === 'right' ? 'md:order-2' : ''
            }`}
          >
            {block.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- merchant upload
              <img
                src={block.imageUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <Placeholder />
            )}
          </div>
          <div className="max-w-xl">
            {block.eyebrow ? <p className="eyebrow text-accent">{block.eyebrow}</p> : null}
            {block.title ? (
              <h2 className="t-title mt-3 text-3xl break-words sm:text-4xl">{block.title}</h2>
            ) : null}
            <div className="mt-5 space-y-4 text-base leading-relaxed text-zinc-600">
              {paragraphs(block.text).map((p, i) => (
                <p key={i} className="break-words whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>
            {block.buttonLabel && block.buttonLink ? (
              <SmartLink href={block.buttonLink} className="btn mt-8 min-h-12 px-7 py-3 text-sm">
                {block.buttonLabel}
              </SmartLink>
            ) : null}
          </div>
        </section>
      );
    case 'banner': {
      const height =
        block.height === 'lg'
          ? 'min-h-[32rem]'
          : block.height === 'sm'
            ? 'min-h-[14rem]'
            : 'min-h-[22rem]';
      return (
        <section
          className={`store-section relative flex overflow-hidden rounded-2xl bg-brand ${height} ${
            block.align === 'center' ? 'items-center justify-center text-center' : 'items-end'
          }`}
        >
          {block.imageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- merchant upload */}
              <img
                src={block.imageUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/30 to-black/10" />
            </>
          ) : null}
          <div
            className={`relative max-w-2xl p-8 sm:p-12 ${
              block.imageUrl ? 'text-white' : 'text-[var(--store-brand-contrast)]'
            }`}
          >
            {block.title ? (
              <h2 className="t-title text-3xl break-words sm:text-5xl">{block.title}</h2>
            ) : null}
            {block.text ? (
              <p className="mt-4 text-base break-words opacity-90 sm:text-lg">{block.text}</p>
            ) : null}
            {block.buttonLabel && block.buttonLink ? (
              <SmartLink
                href={block.buttonLink}
                className={`btn mt-7 min-h-12 px-7 py-3 text-sm ${
                  block.imageUrl ? 'btn-on-image' : 'btn-on-brand'
                }`}
              >
                {block.buttonLabel}
              </SmartLink>
            ) : null}
          </div>
        </section>
      );
    }
    case 'button':
      if (!block.label || !block.link) return null;
      return (
        <div className={`store-section ${alignClass(block.align)}`}>
          <SmartLink
            href={block.link}
            className={`btn min-h-12 px-8 py-3 text-sm ${
              block.style === 'accent' ? 'btn-accent' : ''
            } ${block.style === 'outline' ? '!bg-transparent !text-[var(--btn-bg)]' : ''}`}
          >
            {block.label}
          </SmartLink>
        </div>
      );
    case 'features': {
      const items = block.items.filter((i) => i.title || i.text);
      if (items.length === 0) return null;
      return (
        <section className="store-section">
          {block.title ? (
            <h2 className="t-title mb-8 text-center text-3xl break-words sm:text-4xl">
              {block.title}
            </h2>
          ) : null}
          <div className={`grid gap-4 sm:grid-cols-2 ${items.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
            {items.map((item, i) => (
              <div key={i} className="rounded-2xl bg-surface p-6">
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-full bg-brand text-sm font-bold text-[var(--store-brand-contrast)]"
                >
                  {i + 1}
                </span>
                <h3 className="font-heading mt-4 text-lg font-semibold break-words">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed break-words text-zinc-600">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      );
    }
    case 'testimonials': {
      const items = block.items.filter((i) => i.quote);
      if (items.length === 0) return null;
      return (
        <section className="store-section">
          {block.title ? (
            <h2 className="t-title mb-8 text-center text-3xl break-words sm:text-4xl">
              {block.title}
            </h2>
          ) : null}
          <ul
            className={
              block.layout === 'slider'
                ? '-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]'
                : 'grid gap-4 md:grid-cols-2 lg:grid-cols-3'
            }
          >
            {items.map((item, i) => (
              <li
                key={i}
                className={
                  block.layout === 'slider'
                    ? 'w-[85%] shrink-0 snap-start sm:w-[45%] lg:w-[calc(33.333%-0.7rem)]'
                    : undefined
                }
              >
                <figure className="flex h-full flex-col rounded-2xl border border-zinc-200 p-6">
                  <span
                    aria-hidden="true"
                    className="font-heading text-4xl leading-none text-accent"
                  >
                    “
                  </span>
                  <blockquote className="mt-2 flex-1 text-base leading-relaxed break-words text-zinc-800">
                    {item.quote}
                  </blockquote>
                  {item.author ? (
                    <figcaption className="mt-5 text-sm font-semibold text-zinc-600">
                      {item.author}
                    </figcaption>
                  ) : null}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case 'faq': {
      const items = block.items.filter((i) => i.question);
      if (items.length === 0) return null;
      const boxed = block.style === 'boxed';
      const columns = block.style === 'columns';
      const entry = (item: (typeof items)[number], i: number) => (
        <details
          key={i}
          open={block.openFirst && i === 0}
          className={`group ${
            boxed || columns
              ? 'rounded-2xl border border-zinc-200 bg-page px-5 py-4 open:shadow-sm'
              : 'py-4'
          }`}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
            <span className="break-words">{item.question}</span>
            <span
              aria-hidden="true"
              className={`grid shrink-0 place-items-center text-xl leading-none transition group-open:rotate-45 ${
                boxed ? 'size-8 rounded-full bg-surface text-zinc-600' : 'text-zinc-400'
              }`}
            >
              +
            </span>
          </summary>
          <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-line text-zinc-600">
            {item.answer}
          </p>
        </details>
      );
      return (
        <section className={`store-section mx-auto ${columns ? 'max-w-5xl' : 'max-w-3xl'}`}>
          {block.title ? (
            <h2 className="t-title mb-6 text-center text-3xl break-words sm:text-4xl">
              {block.title}
            </h2>
          ) : null}
          {columns ? (
            <div className="grid items-start gap-3 md:grid-cols-2">{items.map(entry)}</div>
          ) : boxed ? (
            <div className="grid gap-3">{items.map(entry)}</div>
          ) : (
            <div className="divide-y divide-zinc-200 border-y border-zinc-200">
              {items.map(entry)}
            </div>
          )}
        </section>
      );
    }
    case 'video': {
      const videoId = youtubeId(block.url);
      if (!videoId) return null;
      return (
        <section className="store-section">
          {block.title ? (
            <h2 className="t-title mb-6 text-center text-3xl break-words sm:text-4xl">
              {block.title}
            </h2>
          ) : null}
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-900">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              title={block.title || 'Video'}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
        </section>
      );
    }
    case 'slideshow': {
      const slides = block.items.filter((s) => s.imageUrl || s.title || s.text);
      if (slides.length === 0) return null;
      return (
        <Slideshow
          slides={slides}
          height={block.height}
          align={block.align}
          autoplay={block.autoplay}
        />
      );
    }
    case 'gallery': {
      const withImage = block.items.filter((i) => i.imageUrl);
      const items = withImage.length > 0 ? withImage : block.items;
      if (items.length === 0) return null;
      return (
        <section className="store-section">
          <BlockTitle title={block.title} />
          <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${GRID[block.columns]}`}>
            {items.map((item, i) => {
              const tile = (
                <div
                  className={`relative overflow-hidden rounded-xl bg-surface ${
                    RATIO[block.ratio] || (item.imageUrl ? '' : 'aspect-square')
                  }`}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- merchant upload
                    <img
                      src={item.imageUrl}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      className={`w-full transition duration-500 group-hover:scale-[1.03] ${
                        block.ratio === 'natural'
                          ? 'h-auto'
                          : 'absolute inset-0 h-full object-cover'
                      }`}
                    />
                  ) : (
                    <Placeholder />
                  )}
                </div>
              );
              return (
                <div key={i} className="group">
                  {item.link ? <SmartLink href={item.link}>{tile}</SmartLink> : tile}
                </div>
              );
            })}
          </div>
        </section>
      );
    }
    case 'columns': {
      const items = block.items.filter((i) => i.imageUrl || i.title || i.text);
      if (items.length === 0) return null;
      const center = block.align === 'center';
      return (
        <section className="store-section">
          <BlockTitle title={block.title} text={block.text} />
          <div className={`grid gap-5 sm:gap-6 ${GRID[block.columns]}`}>
            {items.map((item, i) => {
              const media = (
                <div
                  className={`relative overflow-hidden rounded-xl bg-surface ${
                    RATIO[block.ratio] || 'aspect-[4/3]'
                  }`}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- merchant upload
                    <img
                      src={item.imageUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <Placeholder />
                  )}
                </div>
              );
              return (
                <article key={i} className={`group ${center ? 'text-center' : ''}`}>
                  {item.link ? <SmartLink href={item.link}>{media}</SmartLink> : media}
                  {item.title ? (
                    <h3 className="font-heading mt-4 text-lg font-semibold break-words">
                      {item.title}
                    </h3>
                  ) : null}
                  {item.text ? (
                    <p className="mt-1.5 text-sm leading-relaxed break-words text-zinc-600">
                      {item.text}
                    </p>
                  ) : null}
                  {item.buttonLabel && item.link ? (
                    <SmartLink
                      href={item.link}
                      className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
                    >
                      {item.buttonLabel} <span aria-hidden="true">→</span>
                    </SmartLink>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      );
    }
    case 'collection':
      return <CollectionBlock block={block} context={context} />;
    case 'productTabs':
      return <ProductTabsBlock block={block} context={context} />;
    case 'collectionList':
      return <CollectionListBlock block={block} />;
    case 'reviews':
      return <ReviewsBlock block={block} />;
    case 'videoGrid':
      return <VideoGridBlock block={block} />;
    case 'cta':
      return <CtaBlock block={block} />;
    case 'logos': {
      const items = block.items.filter((i) => i.imageUrl);
      if (items.length === 0) return null;
      return (
        <section className="store-section text-center">
          {block.title ? <p className="eyebrow mb-6 text-zinc-500">{block.title}</p> : null}
          <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:gap-x-14">
            {items.map((item, i) => {
              const logo = (
                // eslint-disable-next-line @next/next/no-img-element -- merchant upload
                <img
                  src={item.imageUrl}
                  alt={item.alt}
                  loading="lazy"
                  decoding="async"
                  className={`h-8 w-auto max-w-[9rem] object-contain sm:h-10 ${
                    block.grayscale
                      ? 'opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0'
                      : ''
                  }`}
                />
              );
              return (
                <li key={i}>{item.link ? <SmartLink href={item.link}>{logo}</SmartLink> : logo}</li>
              );
            })}
          </ul>
        </section>
      );
    }
    case 'stats': {
      const items = block.items.filter((i) => i.value);
      if (items.length === 0) return null;
      return (
        <section className="store-section">
          <BlockTitle title={block.title} />
          <dl
            className={`grid gap-6 text-center sm:gap-8 ${
              items.length >= 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            {items.map((item, i) => (
              <div key={i}>
                <dt className="sr-only">{item.label}</dt>
                <dd className="font-heading text-4xl font-semibold tracking-tight break-words sm:text-5xl">
                  {item.value}
                </dd>
                <dd className="mt-2 text-sm break-words text-zinc-600">{item.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      );
    }
    case 'quote':
      if (!block.text) return null;
      return (
        <figure className="store-section mx-auto max-w-3xl text-center">
          <span aria-hidden="true" className="font-heading block text-6xl leading-none text-accent">
            “
          </span>
          <blockquote className="font-heading mt-2 text-2xl leading-snug font-medium break-words sm:text-3xl">
            {block.text}
          </blockquote>
          {block.author || block.imageUrl ? (
            <figcaption className="mt-6 flex items-center justify-center gap-3">
              {block.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- merchant upload
                <img
                  src={block.imageUrl}
                  alt=""
                  loading="lazy"
                  className="size-12 rounded-full object-cover"
                />
              ) : null}
              <span className="text-left">
                {block.author ? (
                  <span className="block text-sm font-semibold">{block.author}</span>
                ) : null}
                {block.role ? (
                  <span className="block text-xs text-zinc-500">{block.role}</span>
                ) : null}
              </span>
            </figcaption>
          ) : null}
        </figure>
      );
    case 'countdown': {
      if (!block.endsAt) return null;
      return (
        <section className="store-section">
          <Countdown endsAt={block.endsAt} expiredText={block.expiredText}>
            {block.title ? (
              <h2 className="t-title text-3xl break-words sm:text-4xl">{block.title}</h2>
            ) : null}
            {block.text ? (
              <p className="mx-auto mt-3 max-w-xl text-base break-words opacity-80">{block.text}</p>
            ) : null}
          </Countdown>
          {block.buttonLabel && block.buttonLink ? (
            <div className="mt-8 text-center">
              <SmartLink href={block.buttonLink} className="btn min-h-12 px-8 py-3 text-sm">
                {block.buttonLabel}
              </SmartLink>
            </div>
          ) : null}
        </section>
      );
    }
    case 'marquee': {
      const items = block.items.map((i) => i.text).filter(Boolean);
      if (items.length === 0) return null;
      // Two copies side by side; the row slides by one copy and starts over seamlessly.
      const row = (hidden: boolean) => (
        <ul
          aria-hidden={hidden || undefined}
          className="flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14"
        >
          {[...items, ...items].map((text, i) => (
            <li
              key={i}
              className="flex items-center gap-10 text-sm font-semibold tracking-wide whitespace-nowrap uppercase sm:gap-14 sm:text-base"
            >
              {text}
              <span aria-hidden="true" className="opacity-50">
                ✦
              </span>
            </li>
          ))}
        </ul>
      );
      const band = (
        <div className="block-marquee-wrap store-section overflow-hidden">
          <div
            className="block-marquee flex w-max"
            style={{ '--marquee-duration': MARQUEE_SPEED[block.speed] } as CSSProperties}
          >
            {row(false)}
            {row(true)}
          </div>
        </div>
      );
      return block.link ? <SmartLink href={block.link}>{band}</SmartLink> : band;
    }
    case 'steps': {
      const items = block.items.filter((i) => i.title || i.text);
      if (items.length === 0) return null;
      return (
        <section className="store-section">
          <BlockTitle title={block.title} />
          <ol className={`grid gap-8 sm:grid-cols-2 ${items.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
            {items.map((item, i) => (
              <li key={i} className="relative text-center">
                <span className="font-heading mx-auto grid size-14 place-items-center rounded-full border-2 border-current text-xl font-semibold">
                  {i + 1}
                </span>
                <h3 className="font-heading mt-4 text-lg font-semibold break-words">
                  {item.title}
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed break-words text-zinc-600">
                  {item.text}
                </p>
              </li>
            ))}
          </ol>
        </section>
      );
    }
    case 'spacer': {
      const size = block.size === 'lg' ? 'h-24' : block.size === 'sm' ? 'h-6' : 'h-12';
      return (
        <div aria-hidden="true" className={`flex items-center ${size}`}>
          {block.divider ? <hr className="w-full border-zinc-200" /> : null}
        </div>
      );
    }
  }
}

function BlockTitle({ title, text }: { title: string; text?: string }) {
  if (!title && !text) return null;
  return (
    <div className="mx-auto mb-8 max-w-2xl text-center">
      {title ? <h2 className="t-title text-3xl break-words sm:text-4xl">{title}</h2> : null}
      {text ? <p className="mt-3 text-base break-words text-zinc-600">{text}</p> : null}
    </div>
  );
}

function alignClass(align: 'left' | 'center') {
  return align === 'center' ? 'text-center' : '';
}

function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function Placeholder() {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,var(--store-accent),transparent_60%)] opacity-30" />
  );
}

/** Store paths use client navigation; full links open normally. */
function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** A call-to-action banner: centered, split with a photo, a boxed card or one inline row. */
function CtaBlock({ block }: { block: ThemeBlockOf<'cta'> }) {
  if (!block.title && !block.text) return null;
  const buttons =
    (block.buttonLabel && block.buttonLink) || (block.secondLabel && block.secondLink) ? (
      <div
        className={`flex flex-wrap gap-3 ${
          block.layout === 'centered' || block.layout === 'boxed' ? 'justify-center' : ''
        }`}
      >
        {block.buttonLabel && block.buttonLink ? (
          <SmartLink href={block.buttonLink} className="btn min-h-12 px-7 py-3 text-sm">
            {block.buttonLabel}
          </SmartLink>
        ) : null}
        {block.secondLabel && block.secondLink ? (
          <SmartLink href={block.secondLink} className="btn btn-ghost min-h-12 px-7 py-3 text-sm">
            {block.secondLabel}
          </SmartLink>
        ) : null}
      </div>
    ) : null;
  const copy = (center: boolean) => (
    <>
      {block.eyebrow ? (
        <p className="t-eyebrow text-xs font-semibold tracking-[0.18em] uppercase opacity-75">
          {block.eyebrow}
        </p>
      ) : null}
      {block.title ? (
        <h2 className="t-title mt-2 text-3xl break-words sm:text-4xl">{block.title}</h2>
      ) : null}
      {block.text ? (
        <p
          className={`mt-3 text-base break-words opacity-80 sm:text-lg ${
            center ? 'mx-auto max-w-xl' : 'max-w-xl'
          }`}
        >
          {block.text}
        </p>
      ) : null}
    </>
  );
  const photo = block.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- merchant upload
    <img
      src={block.imageUrl}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover"
    />
  ) : null;

  if (block.layout === 'split') {
    return (
      <section className="store-section grid items-center gap-8 overflow-hidden md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
          {photo ?? (
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,var(--store-accent),transparent_65%)] opacity-40" />
          )}
        </div>
        <div>
          {copy(false)}
          {buttons ? <div className="mt-7">{buttons}</div> : null}
        </div>
      </section>
    );
  }
  if (block.layout === 'inline') {
    return (
      <section className="store-section flex flex-col gap-6 border-y border-current/10 py-8 md:flex-row md:items-center md:justify-between">
        <div>{copy(false)}</div>
        {buttons ? <div className="shrink-0">{buttons}</div> : null}
      </section>
    );
  }
  if (block.layout === 'boxed') {
    return (
      <section className="store-section">
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand px-6 py-14 text-center text-brand-contrast sm:px-12 sm:py-20 [&_.btn]:bg-brand-contrast [&_.btn]:text-brand [&_.btn-ghost]:bg-transparent [&_.btn-ghost]:text-brand-contrast [&_.btn-ghost]:ring-1 [&_.btn-ghost]:ring-current">
          {photo ? (
            <>
              <div className="absolute inset-0 -z-10">{photo}</div>
              <div className="absolute inset-0 -z-10 bg-black/55" />
            </>
          ) : (
            <span className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,var(--store-accent),transparent_55%)] opacity-50" />
          )}
          <div className={photo ? 'text-white' : undefined}>{copy(true)}</div>
          {buttons ? <div className="mt-8">{buttons}</div> : null}
        </div>
      </section>
    );
  }
  return (
    <section className="store-section mx-auto max-w-3xl text-center">
      {copy(true)}
      {buttons ? <div className="mt-8">{buttons}</div> : null}
    </section>
  );
}
