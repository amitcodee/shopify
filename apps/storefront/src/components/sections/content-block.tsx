import { type ThemeBlock, youtubeId } from '@repo/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** A homepage content block added in the theme editor, drawn in the store's theme. */
export function ContentBlock({ block }: { block: ThemeBlock }) {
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <figure key={i} className="flex flex-col rounded-2xl border border-zinc-200 p-6">
                <span aria-hidden="true" className="font-heading text-4xl leading-none text-accent">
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
            ))}
          </div>
        </section>
      );
    }
    case 'faq': {
      const items = block.items.filter((i) => i.question);
      if (items.length === 0) return null;
      return (
        <section className="store-section mx-auto max-w-3xl">
          {block.title ? (
            <h2 className="t-title mb-6 text-center text-3xl break-words sm:text-4xl">
              {block.title}
            </h2>
          ) : null}
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {items.map((item, i) => (
              <details key={i} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="break-words">{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none text-zinc-400 transition group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-line text-zinc-600">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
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
