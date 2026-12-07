'use client';

import { videoEmbedUrl } from '@repo/contracts';
import Link from 'next/link';
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';

export interface Slide {
  imageUrl: string;
  title: string;
  text: string;
  buttonLabel: string;
  link: string;
}

const HEIGHT = { sm: 'min-h-[16rem]', md: 'min-h-[24rem]', lg: 'min-h-[34rem]' } as const;

/**
 * Full-width slides with arrows and dots. Scroll-snap does the sliding, so it also swipes on
 * phones without script; autoplay pauses on hover, focus, a hidden tab and reduced motion.
 */
export function Slideshow({
  slides,
  height,
  align,
  autoplay,
}: {
  slides: Slide[];
  height: keyof typeof HEIGHT;
  align: 'left' | 'center';
  autoplay: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (to: number) => {
      const el = track.current;
      if (!el || slides.length === 0) return;
      const next = (to + slides.length) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    },
    [slides.length],
  );

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!autoplay || paused || slides.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') go(index + 1);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoplay, paused, index, go, slides.length]);

  return (
    <section
      className="store-section relative overflow-hidden rounded-2xl bg-brand"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={track}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            className={`relative flex w-full shrink-0 snap-start ${HEIGHT[height]} ${
              align === 'center' ? 'items-center justify-center text-center' : 'items-end'
            }`}
          >
            {slide.imageUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- merchant upload */}
                <img
                  src={slide.imageUrl}
                  alt=""
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-black/10" />
              </>
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_75%,var(--store-accent),transparent_65%)] opacity-40" />
            )}
            <div
              className={`relative max-w-2xl p-8 sm:p-14 ${
                slide.imageUrl ? 'text-white' : 'text-[var(--store-brand-contrast)]'
              }`}
            >
              {slide.title ? (
                <h2 className="t-title text-3xl break-words sm:text-5xl">{slide.title}</h2>
              ) : null}
              {slide.text ? (
                <p className="mt-4 text-base break-words opacity-90 sm:text-lg">{slide.text}</p>
              ) : null}
              {slide.buttonLabel && slide.link ? (
                <SmartLink
                  href={slide.link}
                  className={`btn mt-7 min-h-12 px-7 py-3 text-sm ${
                    slide.imageUrl ? 'btn-on-image' : 'btn-on-brand'
                  }`}
                >
                  {slide.buttonLabel}
                </SmartLink>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-zinc-900 shadow-sm backdrop-blur transition hover:bg-white sm:grid"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-zinc-900 shadow-sm backdrop-blur transition hover:bg-white sm:grid"
          >
            ›
          </button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                className={`h-2 rounded-full transition-all ${
                  i === index ? 'w-6 bg-white' : 'w-2 bg-white/55 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Days, hours, minutes and seconds until `endsAt`; afterwards the expired text (or nothing). */
export function Countdown({
  endsAt,
  expiredText,
  children,
}: {
  endsAt: string;
  expiredText: string;
  children: ReactNode;
}) {
  const end = Date.parse(endsAt);
  // Rendered first without the clock, so server and browser HTML match.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);
  const left = now === null ? null : Math.max(0, end - now);
  if (left === 0) {
    return expiredText ? (
      <p className="text-center text-lg font-semibold break-words">{expiredText}</p>
    ) : null;
  }
  const parts =
    left === null
      ? null
      : [
          { label: 'Days', value: Math.floor(left / 86_400_000) },
          { label: 'Hours', value: Math.floor(left / 3_600_000) % 24 },
          { label: 'Minutes', value: Math.floor(left / 60_000) % 60 },
          { label: 'Seconds', value: Math.floor(left / 1000) % 60 },
        ];
  return (
    <div className="text-center">
      {children}
      <div
        className="mt-6 flex justify-center gap-3 sm:gap-5"
        role="timer"
        aria-live="off"
        aria-label="Time left"
      >
        {(
          parts ??
          [0, 0, 0, 0].map((value, i) => ({
            value,
            label: ['Days', 'Hours', 'Minutes', 'Seconds'][i]!,
          }))
        ).map((p) => (
          <div
            key={p.label}
            className="min-w-[4.5rem] rounded-xl border border-current/15 bg-current/5 px-3 py-3 sm:min-w-[5.5rem]"
          >
            <span className="block font-heading text-3xl font-semibold tabular-nums sm:text-4xl">
              {parts ? pad(p.value) : '--'}
            </span>
            <span className="mt-1 block text-[11px] tracking-wider uppercase opacity-75">
              {p.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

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

/** Tabs of product lists (e.g. New in / Bestsellers / Sale), switched without a page load. */
export function ProductTabs({
  id,
  panels,
}: {
  id: string;
  panels: { label: string; href: string; content: ReactNode }[];
}) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (to: number) => {
    const next = (to + panels.length) % panels.length;
    setActive(next);
    tabs.current[next]?.focus();
  };
  const current = panels[active] ?? panels[0]!;
  return (
    <div>
      <div
        role="tablist"
        aria-label="Product lists"
        className="mb-8 flex justify-start gap-2 overflow-x-auto pb-1 sm:justify-center"
      >
        {panels.map((panel, i) => (
          <button
            key={panel.label}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') move(i + 1);
              if (e.key === 'ArrowLeft') move(i - 1);
            }}
            className={`shrink-0 rounded-full px-5 py-2 text-sm font-semibold whitespace-nowrap transition ${
              i === active
                ? 'bg-brand text-brand-contrast'
                : 'bg-surface text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {panel.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`}>
        {current.content}
      </div>
      <div className="mt-8 text-center">
        <Link href={current.href} className="btn btn-ghost min-h-11 px-6 py-2.5 text-sm">
          View all {current.label.toLowerCase()} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

/**
 * A YouTube or Vimeo video that loads its player only when pressed (no third-party requests or
 * cookies before then), showing the YouTube thumbnail meanwhile.
 */
export function VideoTile({ url, title }: { url: string; title: string }) {
  const embed = videoEmbedUrl(url);
  const [playing, setPlaying] = useState(false);
  const labelId = useId();
  if (!embed) return null;
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-900">
      {playing ? (
        <iframe
          src={`${embed.embedUrl}${embed.embedUrl.includes('?') ? '&' : '?'}autoplay=1`}
          title={title || 'Video'}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-labelledby={labelId}
          className="group absolute inset-0 grid place-items-center"
        >
          {embed.provider === 'youtube' ? (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img
              src={`https://i.ytimg.com/vi/${embed.id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
            />
          ) : (
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,var(--store-accent),transparent_70%)] opacity-50" />
          )}
          <span className="relative grid size-16 place-items-center rounded-full bg-white/90 text-zinc-900 shadow-lg transition group-hover:scale-110">
            <svg viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span id={labelId} className="sr-only">
            Play {title || 'video'}
          </span>
        </button>
      )}
    </div>
  );
}
