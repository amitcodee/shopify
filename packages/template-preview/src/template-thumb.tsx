/* eslint-disable @next/next/no-img-element -- static same-origin photos with explicit sizes; next/image adds nothing here. */
import {
  contrastingText,
  templateMediaFolder,
  THEME_FONT_STACKS as FONTS,
  type ThemeTemplate,
} from '@repo/contracts';
import type { CSSProperties, ReactNode } from 'react';
import { sampleCategories, sampleProduct } from './template-samples';

function industryPhoto(industry: string): string {
  return `/media/templates/${templateMediaFolder(industry)}/hero.webp`;
}

/** Product photo `n` (1-4, wrapping) for an industry. */
function productPhoto(industry: string, n: number): string {
  return `/media/templates/${templateMediaFolder(industry)}/p${((((n - 1) % 4) + 4) % 4) + 1}.webp`;
}

/** Corner radius per template setting, in em of the thumbnail's base size. */
const RADII = { none: 0, small: 0.25, medium: 0.55, large: 1, pill: 1.3 } as const;
const RATIOS = { square: '1 / 1', portrait: '4 / 5', landscape: '4 / 3' } as const;

/** Soft tint of `hex` over transparent, for soft buttons and borders. */
function tint(hex: string, percent: number): string {
  return `color-mix(in srgb, ${hex} ${percent}%, transparent)`;
}

/** `hex` mixed into `base`, for opaque pastel panels. */
function mix(hex: string, percent: number, base: string): string {
  return `color-mix(in srgb, ${hex} ${percent}%, ${base})`;
}

const money = (n: number) => `$${n}`;

function Img({
  src,
  square,
  priority,
  style,
}: {
  src: string;
  square?: boolean;
  priority?: boolean;
  style?: CSSProperties;
}) {
  return (
    <img
      src={src}
      alt=""
      width={square ? 600 : 1500}
      height={square ? 600 : 1000}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className="block size-full object-cover"
      style={style}
    />
  );
}

/** Tiny line icons, sized in em. */
function Icon({
  name,
  size = 0.95,
}: {
  name: 'search' | 'user' | 'bag' | 'arrow' | 'lock' | 'truck' | 'chat';
  size?: number;
}) {
  const paths = {
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
    bag: 'M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    lock: 'M6 11h12v9H6v-9Zm3 0V8a3 3 0 0 1 6 0v3',
    truck:
      'M3 7h11v9H3V7Zm11 3h4l3 3v3h-7v-6ZM7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
    chat: 'M4 5h16v11H9l-5 4V5Z',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: `${size}em`, height: `${size}em`, flex: 'none' }}
    >
      <path d={paths[name]} />
    </svg>
  );
}

/**
 * A miniature storefront drawn from a template's settings: announcement, header, the hero
 * composition of the template's design style (mirroring the storefront's `Hero`), the trust bar
 * and a product grid, filled with real photos and sample products for the template's industry.
 * Every size is in `em`, so `scale` (the base font size in px) enlarges the whole store crisply.
 * Decorative only.
 */
export function TemplateThumb({
  template,
  tiles = 4,
  className = '',
  scale = 10,
  priority = false,
  phone = false,
  fullPage = false,
}: {
  template: ThemeTemplate;
  tiles?: number;
  className?: string;
  /**
   * Base font size (px number, or any CSS length such as `2.8cqw` to track a container's width);
   * everything scales with it.
   */
  scale?: number | string;
  /** Load the photos eagerly (above-the-fold use only). */
  priority?: boolean;
  /** Phone layout: stacked hero and a two-column grid. */
  phone?: boolean;
  /** Also draw the sections below the products: collections, story, newsletter and footer. */
  fullPage?: boolean;
}) {
  const s = template.settings;
  const r = `${RADII[s.radius]}em`;
  const ind = template.industry;
  const categories = sampleCategories(ind);
  // Different styles of one industry lead with different products.
  const offset = template.id.length % 4;
  const upper = s.headingCase === 'uppercase';
  const heading: CSSProperties = {
    fontFamily: FONTS[s.headingFont],
    textTransform: upper ? 'uppercase' : 'none',
    letterSpacing: upper ? '0.04em' : '-0.015em',
  };
  const eyebrowStyle: CSSProperties = {
    fontSize: '0.5em',
    fontWeight: 700,
    letterSpacing: '0.16em',
    textTransform: 'uppercase',
    margin: 0,
  };
  const buttonBase: CSSProperties = {
    borderRadius: s.radius === 'pill' || s.radius === 'large' ? 999 : r,
    padding: '0.6em 1.2em',
    fontSize: '0.6em',
    fontWeight: 650,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5em',
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    border: '1px solid transparent',
  };
  /** The button in the theme's style, filled with `bg`/`fg` (outline draws in `fg`). */
  const button = (bg: string, fg: string): CSSProperties =>
    s.buttonStyle === 'outline'
      ? { ...buttonBase, borderColor: bg, color: bg }
      : s.buttonStyle === 'soft'
        ? { ...buttonBase, background: bg, color: fg, boxShadow: `0 0.4em 1em -0.3em ${bg}` }
        : { ...buttonBase, background: bg, color: fg };
  const onBrand = contrastingText(s.brandColor);
  const onAccent = contrastingText(s.accentColor);
  const pad = s.density === 'compact' ? 0.9 : s.density === 'spacious' ? 1.4 : 1.15;
  const muted = tint(s.textColor, 62);

  const eyebrow = (text: string, color: string) => <p style={{ ...eyebrowStyle, color }}>{text}</p>;
  const title = (color: string, size: number, extra?: CSSProperties) => (
    <p
      style={{
        ...heading,
        color,
        fontSize: `${size}em`,
        lineHeight: 1.04,
        fontWeight: 700,
        margin: '0.3em 0 0',
        textWrap: 'balance',
        ...extra,
      }}
    >
      {template.sample.heroTitle}
    </p>
  );
  const subtitle = (color: string, align: 'left' | 'center' = 'left', extra?: CSSProperties) => (
    <p
      style={{
        color,
        opacity: 0.8,
        fontSize: '0.58em',
        lineHeight: 1.5,
        margin: `0.8em ${align === 'center' ? 'auto' : '0'} 0`,
        maxWidth: '24em',
        textAlign: align,
        ...extra,
      }}
    >
      {s.heroSubtitle}
    </p>
  );
  const cta = (bg: string = s.brandColor, fg: string = onBrand, marginTop = '0.9em') => (
    <div style={{ marginTop }}>
      <span style={button(bg, fg)}>
        {s.heroCta}
        <Icon name="arrow" size={1.05} />
      </span>
    </div>
  );
  const photo = (src: string, style?: CSSProperties) => (
    <div className="relative overflow-hidden" style={style}>
      <Img src={src} priority={priority} />
    </div>
  );
  const hero1 = industryPhoto(ind);
  const extra = (n: number) => productPhoto(ind, n + offset);
  const fill: CSSProperties = { position: 'absolute', inset: 0 };

  /** A collection shortcut: photo tile with a label, as the catalog/bento/market heroes link them. */
  const tileLabel = (label: string, color: string) => (
    <span
      className="flex items-center justify-between"
      style={{ fontSize: '0.62em', fontWeight: 650, color, gap: '0.4em' }}
    >
      <span className="truncate">{label}</span>
      <Icon name="arrow" size={1} />
    </span>
  );

  let hero: ReactNode;
  switch (phone && template.style === 'split' ? 'fullbleed' : template.style) {
    case 'bold':
      hero = (
        <div
          style={{ background: s.brandColor, borderRadius: r, overflow: 'hidden' }}
          className={phone ? 'grid' : 'grid grid-cols-[1.15fr_1fr] items-stretch'}
        >
          <div style={{ padding: phone ? '1.4em 1.2em' : '1.8em 1.6em' }} className="self-center">
            <div
              style={{
                width: '2.4em',
                height: '0.25em',
                borderRadius: 99,
                background: s.accentColor,
              }}
            />
            {title(onBrand, phone ? 1.45 : 1.95, { fontWeight: 800, lineHeight: 0.95 })}
            {subtitle(onBrand)}
            {cta(onBrand, s.brandColor)}
          </div>
          {photo(hero1, {
            minHeight: phone ? '8em' : '13em',
            order: phone ? -1 : 0,
            background: s.accentColor,
          })}
        </div>
      );
      break;
    case 'classic':
      hero = (
        <div>
          <div className="text-center" style={{ padding: '0.4em 0 1.2em' }}>
            {eyebrow(template.name, muted)}
            {title(s.brandColor, phone ? 1.4 : 1.8, { fontWeight: 500 })}
            <div
              style={{
                width: '2em',
                height: 1,
                background: s.accentColor,
                margin: '0.8em auto 0',
              }}
            />
            {subtitle(muted, 'center')}
            {cta()}
          </div>
          <div className="grid grid-cols-[1fr_1.6fr_1fr]" style={{ gap: '0.4em' }}>
            {photo(extra(1), { borderRadius: r, aspectRatio: '3 / 4' })}
            {photo(hero1, { borderRadius: r })}
            {photo(extra(2), { borderRadius: r, aspectRatio: '3 / 4' })}
          </div>
        </div>
      );
      break;
    case 'split':
      hero = (
        <div className="grid grid-cols-[1fr_1.1fr] items-center" style={{ gap: '1.8em' }}>
          <div>
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, 2, { fontWeight: 650 })}
            {subtitle(muted)}
            {cta()}
          </div>
          <div className="relative" style={{ paddingBottom: '0.6em' }}>
            {photo(hero1, { borderRadius: `calc(${r} * 1.6)`, aspectRatio: '4 / 4.6' })}
            <div
              className="absolute overflow-hidden"
              style={{
                left: '-1.1em',
                bottom: 0,
                width: '32%',
                aspectRatio: '1',
                borderRadius: r,
                border: `0.35em solid ${s.backgroundColor}`,
                boxShadow: '0 0.8em 1.6em -0.6em rgb(0 0 0 / 0.35)',
              }}
            >
              <Img src={extra(1)} square priority={priority} />
            </div>
          </div>
        </div>
      );
      break;
    case 'fullbleed':
      hero = (
        <div
          className="relative flex items-end overflow-hidden"
          style={{ margin: `0 -${pad}em`, minHeight: phone ? '15em' : '15em', background: '#111' }}
        >
          <div style={fill}>
            <Img src={hero1} priority={priority} />
          </div>
          <div
            style={{
              ...fill,
              background:
                'linear-gradient(to top, rgb(0 0 0 / 0.8), rgb(0 0 0 / 0.25) 60%, rgb(0 0 0 / 0.15))',
            }}
          />
          <div className="relative w-full" style={{ padding: `1.4em ${pad + 0.3}em` }}>
            {title('#ffffff', phone ? 1.7 : 2.5, { lineHeight: 0.92 })}
            <div className="flex items-end justify-between" style={{ gap: '1em' }}>
              {subtitle('#ffffff')}
              {phone ? null : cta('#ffffff', '#111111', '0')}
            </div>
          </div>
        </div>
      );
      break;
    case 'editorial':
      hero = (
        <div>
          <div
            className="flex justify-between"
            style={{
              ...eyebrowStyle,
              color: muted,
              borderTop: `1px solid ${s.textColor}`,
              borderBottom: `1px solid ${s.textColor}`,
              padding: '0.5em 0',
            }}
          >
            <span>This season</span>
            {phone ? null : <span>{template.name}</span>}
            <span>The edit</span>
          </div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1.4fr_1fr]'}
            style={{ gap: '1.2em', marginTop: '1.1em' }}
          >
            <div className="flex flex-col">
              {title(s.brandColor, phone ? 1.8 : 2.5, { fontWeight: 400, lineHeight: 0.98 })}
              <div style={{ marginTop: 'auto', paddingTop: '1em' }}>
                {subtitle(s.textColor, 'left', {
                  fontFamily: FONTS[s.headingFont],
                  fontStyle: 'italic',
                  fontSize: '0.7em',
                })}
                {cta()}
              </div>
            </div>
            {phone ? null : photo(hero1, { aspectRatio: '5 / 6', borderRadius: r })}
          </div>
        </div>
      );
      break;
    case 'catalog':
      hero = (
        <div className={phone ? 'grid' : 'grid grid-cols-[2fr_1fr]'} style={{ gap: '0.5em' }}>
          <div
            className="relative flex items-center overflow-hidden"
            style={{ borderRadius: r, minHeight: '12.5em', background: '#111' }}
          >
            <div style={fill}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background:
                  'linear-gradient(to right, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.35), transparent)',
              }}
            />
            <div className="relative" style={{ padding: '1.3em', maxWidth: '75%' }}>
              {title('#ffffff', 1.5)}
              {subtitle('#ffffff')}
              {cta('#ffffff', '#111111')}
            </div>
          </div>
          {phone ? null : (
            <div className="grid grid-rows-2" style={{ gap: '0.5em' }}>
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="relative flex items-end overflow-hidden"
                  style={{ borderRadius: r, background: '#111' }}
                >
                  <div style={fill}>
                    <Img src={extra(i + 2)} square priority={priority} />
                  </div>
                  <div
                    style={{
                      ...fill,
                      background: 'linear-gradient(to top, rgb(0 0 0 / 0.7), transparent 70%)',
                    }}
                  />
                  <div className="relative w-full" style={{ padding: '0.7em' }}>
                    {tileLabel(categories[i]!, '#ffffff')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
      break;
    case 'banner':
    case 'fresh': {
      const fresh = template.style === 'fresh';
      const from = s.brandColor;
      hero = fresh ? (
        <div>
          <div
            className="relative overflow-hidden"
            style={{
              background: s.brandColor,
              color: onBrand,
              borderRadius: r,
              clipPath: 'ellipse(150% 100% at 50% 0%)',
              padding: phone ? '1.4em 1.2em 3.4em' : '1.8em 1.8em 3.6em',
            }}
          >
            <div
              style={{
                ...fill,
                opacity: 0.1,
                backgroundImage: `radial-gradient(${onBrand} 0.08em, transparent 0.12em)`,
                backgroundSize: '1.6em 1.6em',
              }}
            />
            <div
              className={
                phone ? 'relative grid' : 'relative grid grid-cols-[1.15fr_1fr] items-center'
              }
              style={{ gap: '1.2em' }}
            >
              <div>
                {title(onBrand, phone ? 1.5 : 2, { fontWeight: 800 })}
                {subtitle(onBrand)}
                {cta(s.accentColor, onAccent)}
              </div>
              {phone ? null : (
                <div className="relative mx-auto" style={{ width: '82%', aspectRatio: '1' }}>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-6%',
                      borderRadius: 999,
                      border: `0.12em dashed ${tint(onBrand, 35)}`,
                    }}
                  />
                  {photo(hero1, {
                    borderRadius: 999,
                    height: '100%',
                    background: s.accentColor,
                    boxShadow: '0 1em 2em -1em rgb(0 0 0 / 0.5)',
                  })}
                </div>
              )}
            </div>
          </div>
          <div
            className="relative grid"
            style={{
              gridTemplateColumns: `repeat(${phone ? 2 : 4}, minmax(0, 1fr))`,
              gap: '0.45em',
              margin: '-2.3em 0.8em 0',
            }}
          >
            {[...categories, 'Offers'].slice(0, phone ? 2 : 4).map((c, i) => (
              <div
                key={c}
                className="flex items-center justify-between"
                style={{
                  background: s.backgroundColor,
                  borderRadius: '0.7em',
                  padding: '0.45em 0.45em 0.45em 0.65em',
                  boxShadow: '0 0.6em 1.4em -0.8em rgb(0 0 0 / 0.45)',
                  gap: '0.4em',
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate" style={{ fontSize: '0.58em', fontWeight: 650 }}>
                    {c}
                  </span>
                  <span className="block" style={{ fontSize: '0.46em', color: muted }}>
                    Shop now
                  </span>
                </span>
                <span
                  className="block shrink-0 overflow-hidden"
                  style={{ width: '1.9em', height: '1.9em', borderRadius: '0.45em' }}
                >
                  <Img src={productPhoto(ind, i + 1)} square priority={priority} />
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="relative overflow-hidden"
          style={{
            borderRadius: `calc(${r} * 1.5)`,
            minHeight: '12.5em',
            background: `linear-gradient(135deg, ${from} 0%, ${s.accentColor} 100%)`,
          }}
        >
          <div
            className="absolute"
            style={{
              right: '-2.5em',
              top: '-2.5em',
              width: '9em',
              height: '9em',
              borderRadius: 999,
              background: tint('#ffffff', 8),
            }}
          />
          <div
            className={phone ? 'relative' : 'relative grid grid-cols-2 items-center'}
            style={{ padding: '1.6em 1.5em', gap: '1.3em' }}
          >
            <div>
              {title(onBrand, phone ? 1.45 : 1.8, { fontWeight: 750 })}
              {subtitle(onBrand)}
              {cta(onBrand, s.brandColor)}
            </div>
            {phone
              ? null
              : photo(hero1, {
                  aspectRatio: '4 / 3',
                  borderRadius: `calc(${r} * 1.3)`,
                  boxShadow: '0 1em 2em -0.8em rgb(0 0 0 / 0.5)',
                  transform: 'rotate(1.5deg)',
                })}
          </div>
        </div>
      );
      break;
    }
    case 'noir':
      hero = (
        <div
          className="relative grid place-items-center overflow-hidden text-center"
          style={{ margin: `0 -${pad}em`, minHeight: '15em', background: '#050506' }}
        >
          <div style={{ ...fill, opacity: 0.7 }}>
            <Img src={hero1} priority={priority} />
          </div>
          <div
            style={{
              ...fill,
              background:
                'radial-gradient(ellipse at center, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.8) 75%)',
            }}
          />
          <div className="relative" style={{ padding: '1.6em' }}>
            {eyebrow(template.name, '#f4f4f5cc')}
            {title('#f4f4f5', phone ? 1.5 : 2, { fontWeight: 500, marginTop: '0.6em' })}
            <div
              style={{ width: '2em', height: 1, background: s.accentColor, margin: '0.9em auto 0' }}
            />
            {subtitle('#f4f4f5', 'center')}
            {cta('#ffffff', '#111111')}
          </div>
        </div>
      );
      break;
    case 'bento': {
      const panel = (bg: string, children: ReactNode, key?: number) => (
        <div
          key={key}
          className="relative overflow-hidden"
          style={{ background: bg, borderRadius: '1.6em' }}
        >
          {children}
        </div>
      );
      hero = (
        <div className={phone ? 'grid' : 'grid grid-cols-[1.65fr_1fr]'} style={{ gap: '0.5em' }}>
          {panel(
            mix(s.accentColor, 14, s.backgroundColor),
            <div className={phone ? 'grid' : 'grid grid-cols-[1.05fr_1fr]'}>
              <div style={{ padding: '1.4em 1.3em' }} className="self-center">
                {eyebrow(template.name, s.accentColor)}
                {title(s.brandColor, phone ? 1.4 : 1.6)}
                {subtitle(muted)}
                {cta()}
              </div>
              {photo(hero1, {
                margin: '0.45em',
                borderRadius: '1.2em',
                minHeight: phone ? '7em' : '11em',
                order: phone ? -1 : 0,
              })}
            </div>,
          )}
          {phone ? null : (
            <div className="grid grid-rows-2" style={{ gap: '0.5em' }}>
              {[0, 1].map((i) =>
                panel(
                  i ? s.surfaceColor : mix(s.brandColor, 10, s.backgroundColor),
                  <>
                    <div
                      className="absolute overflow-hidden"
                      style={{
                        top: '0.4em',
                        right: '0.4em',
                        bottom: '0.4em',
                        width: '44%',
                        borderRadius: '1.1em',
                      }}
                    >
                      <Img src={extra(i + 2)} square priority={priority} />
                    </div>
                    <div
                      className="relative flex h-full flex-col justify-between"
                      style={{ padding: '0.8em', maxWidth: '54%' }}
                    >
                      <div>
                        {eyebrow('Collection', muted)}
                        <p
                          style={{
                            ...heading,
                            fontSize: '0.85em',
                            fontWeight: 700,
                            margin: '0.25em 0 0',
                            color: s.brandColor,
                            lineHeight: 1.1,
                          }}
                        >
                          {categories[i]}
                        </p>
                      </div>
                      <span
                        className="grid place-items-center"
                        style={{
                          width: '1.6em',
                          height: '1.6em',
                          borderRadius: 999,
                          background: s.backgroundColor,
                          boxShadow: '0 0.1em 0.3em rgb(0 0 0 / 0.12)',
                        }}
                      >
                        <Icon name="arrow" size={0.75} />
                      </span>
                    </div>
                  </>,
                  i,
                ),
              )}
            </div>
          )}
        </div>
      );
      break;
    }
    case 'market': {
      const ink = s.textColor;
      hero = (
        <div
          className="grid"
          style={{
            gap: '0.4em',
            gridTemplateColumns: phone ? '1fr 1fr' : '1.6fr 1fr 0.85fr',
            gridTemplateRows: phone ? 'auto auto' : '1fr 1fr',
          }}
        >
          <div
            className="relative flex items-center overflow-hidden"
            style={{
              background: s.brandColor,
              color: onBrand,
              borderRadius: r,
              minHeight: phone ? '10em' : '13.5em',
              gridRow: phone ? 'auto' : '1 / 3',
              gridColumn: phone ? '1 / 3' : 'auto',
            }}
          >
            <div style={{ position: 'absolute', inset: '0 0 0 35%' }}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background: `linear-gradient(to right, ${s.brandColor} 35%, ${tint(s.brandColor, 55)} 55%, transparent)`,
              }}
            />
            <div className="relative" style={{ padding: '1.2em', maxWidth: '68%' }}>
              <span
                style={{
                  ...eyebrowStyle,
                  letterSpacing: '0.08em',
                  background: s.accentColor,
                  color: onAccent,
                  padding: '0.3em 0.6em',
                  borderRadius: '0.2em',
                }}
              >
                {template.name}
              </span>
              {title(onBrand, phone ? 1.35 : 1.65, { fontWeight: 800, marginTop: '0.6em' })}
              {subtitle(onBrand)}
              {cta(onBrand, s.brandColor)}
            </div>
          </div>
          {[0, 1].map((i) => (
            <div
              key={i}
              className="relative overflow-hidden"
              style={{
                background: i ? ink : s.accentColor,
                color: i ? s.backgroundColor : onAccent,
                borderRadius: r,
                minHeight: '6em',
                padding: '0.7em',
              }}
            >
              <div
                className="absolute overflow-hidden"
                style={{ right: 0, bottom: 0, width: '52%', height: '78%', borderTopLeftRadius: r }}
              >
                <Img src={extra(i + 2)} square priority={priority} />
              </div>
              <div className="relative" style={{ maxWidth: '48%' }}>
                <p
                  style={{
                    ...heading,
                    fontSize: '0.8em',
                    fontWeight: 800,
                    margin: 0,
                    lineHeight: 1.1,
                  }}
                >
                  {categories[i]}
                </p>
                <p
                  style={{
                    fontSize: '0.48em',
                    fontWeight: 650,
                    margin: '0.5em 0 0',
                    textDecoration: 'underline',
                  }}
                >
                  Shop now
                </p>
              </div>
            </div>
          ))}
          {phone ? null : (
            <div
              className="relative flex items-end overflow-hidden"
              style={{
                borderRadius: r,
                gridColumn: 3,
                gridRow: '1 / 3',
                background: s.surfaceColor,
              }}
            >
              <div style={fill}>
                <Img src={extra(1)} square priority={priority} />
              </div>
              <div
                className="relative w-full"
                style={{
                  margin: '0.45em',
                  background: s.backgroundColor,
                  borderRadius: r,
                  padding: '0.45em 0.6em',
                }}
              >
                {tileLabel('Shop everything', s.textColor)}
              </div>
            </div>
          )}
        </div>
      );
      break;
    }
    case 'poster':
      hero = (
        <div>
          <p
            style={{
              ...heading,
              color: s.brandColor,
              fontSize: phone ? '2.5em' : '3.6em',
              fontWeight: 800,
              lineHeight: 0.86,
              letterSpacing: '-0.01em',
              margin: 0,
            }}
          >
            {template.sample.heroTitle}
          </p>
          <div
            className="flex items-center justify-between"
            style={{
              borderTop: `0.25em solid ${s.accentColor}`,
              marginTop: '0.7em',
              paddingTop: '0.6em',
              gap: '1em',
            }}
          >
            {subtitle(muted, 'left', { margin: 0 })}
            {phone ? null : cta(undefined, undefined, '0')}
          </div>
          <div
            className="grid grid-cols-[1fr_1.5fr_1fr]"
            style={{ gap: '0.35em', marginTop: '0.8em' }}
          >
            {photo(extra(1), { aspectRatio: '4 / 5' })}
            {photo(hero1, {})}
            {photo(extra(2), { aspectRatio: '4 / 5' })}
          </div>
        </div>
      );
      break;
    case 'luxe':
      hero = (
        <div>
          <div
            className="relative flex items-center overflow-hidden"
            style={{
              borderRadius: r,
              minHeight: phone ? '12em' : '14em',
              background: s.surfaceColor,
            }}
          >
            <div style={fill}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background: `linear-gradient(to right, ${s.backgroundColor} 0%, ${tint(s.backgroundColor, phone ? 85 : 80)} 40%, transparent 75%)`,
              }}
            />
            <div
              className="relative"
              style={{ padding: '1.4em 1.6em', maxWidth: phone ? '90%' : '52%' }}
            >
              {eyebrow(template.name, muted)}
              {title(s.brandColor, phone ? 1.45 : 1.75, { fontWeight: 400 })}
              {subtitle(s.textColor)}
              <div className="flex items-center" style={{ gap: '1em', marginTop: '0.9em' }}>
                {cta(undefined, undefined, '0')}
                {phone ? null : (
                  <span
                    style={{ fontSize: '0.55em', fontWeight: 650, textDecoration: 'underline' }}
                  >
                    Browse collections
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-center" style={{ gap: '1.4em', marginTop: '0.9em' }}>
            {[...categories, 'New in'].slice(0, phone ? 3 : 4).map((c, i) => (
              <div key={c} className="flex flex-col items-center" style={{ gap: '0.35em' }}>
                <span
                  className="block overflow-hidden"
                  style={{
                    width: '2.6em',
                    height: '2.6em',
                    borderRadius: 999,
                    border: `1px solid ${tint(s.textColor, 10)}`,
                  }}
                >
                  <Img src={productPhoto(ind, i + 1)} square priority={priority} />
                </span>
                <span style={{ fontSize: '0.5em', fontWeight: 550 }}>{c}</span>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    case 'rail':
      hero = (
        <div className={phone ? 'grid' : 'grid grid-cols-[1fr_3.4fr]'} style={{ gap: '0.45em' }}>
          {phone ? null : (
            <div style={{ border: `1px solid ${tint(s.textColor, 14)}`, borderRadius: r }}>
              <p
                style={{
                  background: s.brandColor,
                  color: onBrand,
                  fontSize: '0.5em',
                  fontWeight: 650,
                  margin: 0,
                  padding: '0.7em 0.9em',
                }}
              >
                Collections
              </p>
              {[...categories, 'New in', 'Sale'].map((c) => (
                <p
                  key={c}
                  className="flex items-center justify-between truncate"
                  style={{ fontSize: '0.5em', margin: 0, padding: '0.7em 0.9em', fontWeight: 500 }}
                >
                  {c}
                  <Icon name="arrow" size={0.9} />
                </p>
              ))}
            </div>
          )}
          <div>
            <div
              className="relative flex items-center overflow-hidden"
              style={{ minHeight: phone ? '10em' : '10.5em', borderRadius: r, background: '#111' }}
            >
              <div style={fill}>
                <Img src={hero1} priority={priority} />
              </div>
              <div
                style={{
                  ...fill,
                  background:
                    'linear-gradient(to right, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.35), transparent)',
                }}
              />
              <div className="relative" style={{ padding: '1em 1.2em', maxWidth: '68%' }}>
                {title('#fff', phone ? 1.35 : 1.5)}
                {subtitle('#fff')}
                {cta('#fff', '#111')}
              </div>
            </div>
            {phone ? null : (
              <div className="grid grid-cols-3" style={{ gap: '0.45em', marginTop: '0.45em' }}>
                {[1, 2, 3].map((n) => (
                  <div key={n}>{photo(extra(n), { borderRadius: r, aspectRatio: '16 / 9' })}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
      break;
    case 'mosaic': {
      const block = (label: string, bg: string, fg: string) => (
        <div
          className="flex flex-col justify-between"
          style={{ background: bg, color: fg, padding: '0.8em', minHeight: '5.5em' }}
        >
          <span style={{ ...heading, fontSize: '0.8em', fontWeight: 700 }}>{label}</span>
          <Icon name="arrow" size={1} />
        </div>
      );
      hero = (
        <div className="grid grid-cols-2">
          <div style={{ background: s.brandColor, padding: '1.2em 1.1em' }}>
            {title(onBrand, phone ? 1.3 : 1.6)}
            {subtitle(onBrand)}
            {cta(onBrand, s.brandColor)}
          </div>
          {photo(hero1, { minHeight: '8em' })}
          <div className="grid grid-cols-2">
            {photo(extra(1), { minHeight: '5.5em' })}
            {block(categories[0] ?? 'New in', s.accentColor, onAccent)}
          </div>
          <div className="grid grid-cols-2">
            {photo(extra(2), { minHeight: '5.5em' })}
            {block(categories[1] ?? 'Sale', s.textColor, s.backgroundColor)}
          </div>
        </div>
      );
      break;
    }
    case 'showroom':
      hero = (
        <div style={{ background: s.surfaceColor, borderRadius: r, padding: '1.3em' }}>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1fr_1.35fr] items-end'}
            style={{ gap: '1.2em' }}
          >
            <div>
              {eyebrow(template.name, muted)}
              {title(s.brandColor, phone ? 1.35 : 1.6, { fontWeight: 600 })}
              {subtitle(muted)}
              {cta()}
            </div>
            {photo(hero1, { aspectRatio: '4 / 3', borderRadius: r })}
          </div>
          {phone ? null : (
            <div
              className="grid grid-cols-[1fr_1fr_1.2fr] items-end"
              style={{ gap: '1em', marginTop: '0.9em' }}
            >
              {photo(extra(1), { aspectRatio: '1', borderRadius: r })}
              {photo(extra(2), { aspectRatio: '1', borderRadius: r })}
              <div>
                {categories.map((c) => (
                  <p
                    key={c}
                    className="flex items-center justify-between"
                    style={{
                      borderTop: `1px solid ${tint(s.textColor, 18)}`,
                      fontSize: '0.52em',
                      fontWeight: 550,
                      margin: 0,
                      padding: '0.55em 0',
                    }}
                  >
                    {c}
                    <Icon name="arrow" size={0.9} />
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      );
      break;
    case 'arch':
      hero = (
        <div
          className={phone ? 'grid' : 'grid grid-cols-[1fr_1.25fr] items-end'}
          style={{
            background: s.surfaceColor,
            borderRadius: `calc(${r} * 1.6)`,
            padding: '1.4em 1.4em 0',
            gap: '1em',
            overflow: 'hidden',
          }}
        >
          <div style={{ paddingBottom: phone ? 0 : '1.2em' }}>
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, phone ? 1.4 : 1.7, { fontWeight: 500 })}
            {subtitle(s.textColor)}
            {cta()}
          </div>
          <div className="grid grid-cols-3 items-end" style={{ gap: '0.3em' }}>
            {[extra(1), hero1, extra(2)].map((src, i) => (
              <div
                key={src}
                className="relative overflow-hidden"
                style={{
                  borderRadius: '99em 99em 0 0',
                  aspectRatio: i === 1 ? '3 / 5.4' : i === 0 ? '3 / 4' : '3 / 4.6',
                }}
              >
                <Img src={src} priority={priority} />
              </div>
            ))}
          </div>
        </div>
      );
      break;
    case 'spotlight':
      hero = (
        <div
          className="relative text-center"
          style={{
            margin: `0 -${pad}em`,
            padding: `1.2em ${pad}em 1.4em`,
            background: `radial-gradient(70% 60% at 50% 68%, ${tint(s.accentColor, 45)}, transparent 72%)`,
          }}
        >
          {eyebrow(template.name, muted)}
          {title(s.brandColor, phone ? 1.8 : 2.5, { fontWeight: 700 })}
          {subtitle(muted, 'center')}
          {cta(s.accentColor, onAccent)}
          <div
            className="relative mx-auto overflow-hidden"
            style={{
              marginTop: '1em',
              width: phone ? '92%' : '66%',
              aspectRatio: '16 / 10',
              borderRadius: '1.2em',
              boxShadow: `0 1.6em 3.6em -0.8em ${tint(s.accentColor, 70)}`,
            }}
          >
            <Img src={hero1} priority={priority} />
          </div>
        </div>
      );
      break;
    case 'duo':
      hero = (
        <div
          className={phone ? 'grid' : 'grid grid-cols-2'}
          style={{ margin: `0 -${pad}em`, background: s.surfaceColor }}
        >
          {photo(hero1, { minHeight: phone ? '9em' : '17em' })}
          <div className="flex flex-col justify-center" style={{ padding: '1.4em 1.6em' }}>
            {eyebrow(template.name, muted)}
            {title(s.brandColor, phone ? 1.5 : 1.95, { fontWeight: 600 })}
            {subtitle(s.textColor)}
            {cta()}
            {phone
              ? null
              : photo(extra(1), { aspectRatio: '16 / 9', marginTop: '1em', width: '70%' })}
          </div>
        </div>
      );
      break;
    case 'lookbook':
      hero = (
        <div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1.4fr_1fr] items-end'}
            style={{ gap: '1em' }}
          >
            {title(s.brandColor, phone ? 1.7 : 2.3, { fontWeight: 500 })}
            <div>
              {subtitle(muted)}
              {cta()}
            </div>
          </div>
          <div
            className={`grid ${phone ? 'grid-cols-2' : 'grid-cols-4'} items-start`}
            style={{ gap: '0.5em', marginTop: '1em', paddingBottom: phone ? 0 : '1.4em' }}
          >
            {[hero1, extra(1), extra(2), extra(3)].slice(0, phone ? 2 : 4).map((src, i) => (
              <div key={src} style={{ transform: i % 2 ? 'translateY(1.4em)' : undefined }}>
                {photo(src, { aspectRatio: '3 / 4' })}
                <p style={{ ...eyebrowStyle, color: muted, marginTop: '0.6em' }}>Look 0{i + 1}</p>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    case 'ticker':
      hero = (
        <div>
          <div
            className="overflow-hidden whitespace-nowrap"
            style={{
              ...heading,
              background: s.accentColor,
              color: onAccent,
              fontSize: '1.1em',
              fontWeight: 700,
              margin: `0 -${pad / 1.1}em`,
              padding: '0.3em 0',
            }}
          >
            {`${template.sample.heroTitle} — `.repeat(6)}
          </div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1.5fr_1fr]'}
            style={{ gap: '0.5em', marginTop: '0.5em' }}
          >
            {photo(hero1, { minHeight: phone ? '8em' : '13em', borderRadius: r })}
            <div
              className="flex flex-col justify-between"
              style={{ background: s.brandColor, padding: '1.1em', borderRadius: r }}
            >
              {title(onBrand, phone ? 1.5 : 1.8, { fontWeight: 800, lineHeight: 0.95 })}
              <div>
                {subtitle(onBrand)}
                {cta(onBrand, s.brandColor)}
              </div>
            </div>
          </div>
        </div>
      );
      break;
    case 'pop':
      hero = (
        <div
          className={phone ? 'grid' : 'grid grid-cols-[1fr_1.15fr] items-center'}
          style={{
            background: mix(s.accentColor, 22, s.backgroundColor),
            borderRadius: '1.8em',
            padding: '1.5em',
            gap: '1em',
          }}
        >
          <div>
            {title(s.brandColor, phone ? 1.6 : 2.1, { fontWeight: 800 })}
            {subtitle(s.textColor)}
            {cta()}
          </div>
          <div className="relative grid grid-cols-3 items-center">
            {[extra(1), hero1, extra(2)].map((src, i) => (
              <div
                key={src}
                className="relative overflow-hidden"
                style={{
                  aspectRatio: '3 / 4',
                  borderRadius: '1em',
                  border: `0.2em solid ${s.backgroundColor}`,
                  boxShadow: '0 0.8em 1.6em -0.6em rgb(0 0 0 / 0.45)',
                  zIndex: i === 1 ? 1 : 0,
                  transform:
                    i === 1
                      ? 'scale(1.12)'
                      : i === 0
                        ? 'translateX(0.4em) rotate(-6deg)'
                        : 'translateX(-0.4em) rotate(6deg)',
                }}
              >
                <Img src={src} priority={priority} />
              </div>
            ))}
            <span
              className="absolute grid place-items-center text-center"
              style={{
                top: '-0.9em',
                right: 0,
                zIndex: 2,
                width: '4.4em',
                height: '4.4em',
                borderRadius: 999,
                background: s.accentColor,
                color: onAccent,
                fontSize: '0.6em',
                fontWeight: 800,
                lineHeight: 1.1,
                transform: 'rotate(12deg)',
              }}
            >
              New in
            </span>
          </div>
        </div>
      );
      break;
    case 'swiss':
      hero = (
        <div style={{ borderTop: `0.15em solid ${s.textColor}` }}>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1fr_3fr]'}
            style={{ gap: '0.8em', padding: '0.8em 0' }}
          >
            {eyebrow(template.name, muted)}
            {title(s.brandColor, phone ? 1.7 : 2.4, { fontWeight: 700, margin: 0 })}
          </div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1fr_3fr]'}
            style={{
              gap: '0.8em',
              borderTop: `1px solid ${tint(s.textColor, 22)}`,
              paddingTop: '0.8em',
            }}
          >
            <div>
              {subtitle(muted, 'left', { margin: 0 })}
              {cta(undefined, undefined, '0.7em')}
              {phone
                ? null
                : categories.map((c, i) => (
                    <p
                      key={c}
                      className="flex"
                      style={{
                        borderTop: `1px solid ${tint(s.textColor, 22)}`,
                        fontSize: '0.52em',
                        fontWeight: 550,
                        gap: '0.7em',
                        margin: i === 0 ? '1em 0 0' : 0,
                        padding: '0.5em 0',
                      }}
                    >
                      <span style={{ color: muted }}>0{i + 1}</span>
                      {c}
                    </p>
                  ))}
            </div>
            {photo(hero1, { aspectRatio: '16 / 9' })}
          </div>
        </div>
      );
      break;
    case 'vitrine':
      hero = (
        <div
          style={{
            position: 'relative',
            borderRadius: r,
            overflow: 'hidden',
            background: s.surfaceColor,
          }}
        >
          {photo(hero1, {
            aspectRatio: phone ? '4 / 3' : '16 / 9',
            filter: 'blur(2px)',
            transform: 'scale(1.05)',
          })}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `color-mix(in srgb, ${s.backgroundColor} 55%, transparent)`,
            }}
          />
          <div
            className={phone ? 'grid' : 'grid grid-cols-2'}
            style={{ position: 'relative', padding: '1.4em 1em', gap: '1em', alignItems: 'center' }}
          >
            <div>
              {eyebrow(template.name, s.accentColor)}
              {title(s.brandColor, phone ? 1.5 : 2)}
              {subtitle(muted)}
              {cta()}
            </div>
            {phone
              ? null
              : photo(hero1, {
                  aspectRatio: '4 / 5',
                  borderRadius: r,
                  boxShadow: '0 1.5em 3em -1em rgba(0,0,0,0.3)',
                  border: `1px solid ${tint(s.textColor, 8)}`,
                })}
          </div>
        </div>
      );
      break;
    case 'cascade':
      hero = (
        <div
          className={phone ? 'grid' : 'grid grid-cols-2'}
          style={{ gap: '1em', alignItems: 'center' }}
        >
          <div>
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, phone ? 1.5 : 2.2)}
            {subtitle(muted)}
            {cta()}
          </div>
          <div style={{ position: 'relative', height: phone ? '10em' : '14em' }}>
            {[hero1, productPhoto(ind, 2 + offset), productPhoto(ind, 3 + offset)]
              .slice(0, 3)
              .map((src, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    width: i === 0 ? '65%' : '50%',
                    aspectRatio: '3 / 4',
                    borderRadius: r,
                    overflow: 'hidden',
                    boxShadow: '0 1.2em 2.5em -0.8em rgba(0,0,0,0.35)',
                    border: `1px solid ${tint(s.textColor, 10)}`,
                    zIndex: 3 - i,
                    left: `${i * 20}%`,
                    top: `${i * 12}%`,
                    transform: `rotate(${i * 4 - 3}deg)`,
                  }}
                >
                  <Img src={src} priority={i === 0 && priority} />
                </div>
              ))}
          </div>
        </div>
      );
      break;
    case 'wave': {
      const waveTiles = categories.slice(0, 3);
      hero = (
        <div>
          <div
            style={{
              position: 'relative',
              borderRadius: r,
              overflow: 'hidden',
              background: s.brandColor,
              color: contrastingText(s.brandColor),
              paddingBottom: '1.2em',
            }}
          >
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '1.2em',
                color: s.backgroundColor,
              }}
            >
              <path fill="currentColor" d="M0 60c240-40 480 20 720 10S1200 30 1440 70v50H0Z" />
            </svg>
            <div
              className={phone ? 'grid' : 'grid grid-cols-2'}
              style={{
                padding: '1.2em 1em',
                gap: '1em',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              <div>
                {title('currentColor', phone ? 1.5 : 2)}
                {subtitle('currentColor', 'left', { opacity: 0.85 })}
                {cta(s.accentColor, contrastingText(s.accentColor))}
              </div>
              {phone
                ? null
                : photo(hero1, {
                    aspectRatio: '4 / 3',
                    borderRadius: r,
                    boxShadow: '0 1.5em 3em -1em rgba(0,0,0,0.5)',
                  })}
            </div>
          </div>
          {waveTiles.length > 0 ? (
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${waveTiles.length}, 1fr)`,
                gap: '0.4em',
                marginTop: '-0.5em',
                padding: '0 0.5em',
              }}
            >
              {waveTiles.map((c, i) => (
                <div
                  key={c}
                  className="flex items-center"
                  style={{
                    borderRadius: r,
                    background: s.backgroundColor,
                    boxShadow: '0 0.8em 1.8em -0.8em rgba(0,0,0,0.15)',
                    border: `1px solid ${tint(s.textColor, 8)}`,
                    padding: '0.4em',
                    gap: '0.4em',
                    fontSize: '0.5em',
                    fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      width: '2em',
                      height: '2em',
                      borderRadius: '0.5em',
                      overflow: 'hidden',
                      flexShrink: 0,
                      position: 'relative',
                    }}
                  >
                    <Img src={productPhoto(ind, i + 1 + offset)} square />
                  </span>
                  {c}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      );
      break;
    }
    case 'marquee': {
      const stripPhotos = [
        hero1,
        ...Array.from({ length: 3 }, (_, i) => productPhoto(ind, i + 2 + offset)),
      ];
      hero = (
        <div>
          {title(s.brandColor, phone ? 1.8 : 3, { lineHeight: 0.86 })}
          <div className="flex" style={{ gap: '0.5em', alignItems: 'center', marginTop: '0.5em' }}>
            {subtitle(muted, 'left', { flex: 1 })}
            {cta(undefined, undefined, '0')}
          </div>
          <div
            style={{
              display: 'flex',
              gap: '0.3em',
              marginTop: '0.8em',
              overflow: 'hidden',
              background: s.surfaceColor,
              padding: '0.3em',
              borderRadius: r,
            }}
          >
            {stripPhotos.map((src, i) => (
              <div
                key={i}
                style={{
                  position: 'relative',
                  aspectRatio: '4 / 3',
                  width: '5em',
                  flexShrink: 0,
                  borderRadius: `calc(${r} * 0.6)`,
                  overflow: 'hidden',
                }}
              >
                <Img src={src} priority={i === 0 && priority} />
              </div>
            ))}
          </div>
        </div>
      );
      break;
    }
    case 'stack': {
      const stackTiles = categories.slice(0, 2);
      hero = (
        <div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-2'}
            style={{
              borderRadius: `${r} ${r} 0 0`,
              overflow: 'hidden',
              background: s.brandColor,
              color: contrastingText(s.brandColor),
            }}
          >
            <div style={{ padding: '1.2em 1em' }}>
              {title('currentColor', phone ? 1.5 : 2.2)}
              {subtitle('currentColor', 'left', { opacity: 0.9 })}
              {cta(contrastingText(s.brandColor), s.brandColor)}
            </div>
            {phone ? null : photo(hero1, { aspectRatio: '4 / 3' })}
          </div>
          {stackTiles.length >= 2 ? (
            <div
              className="grid grid-cols-2"
              style={{ borderRadius: `0 0 ${r} ${r}`, overflow: 'hidden' }}
            >
              {stackTiles.map((c, i) => (
                <div
                  key={c}
                  style={{
                    background: i === 0 ? s.accentColor : s.textColor,
                    color: i === 0 ? contrastingText(s.accentColor) : s.backgroundColor,
                    padding: '0.8em',
                    minHeight: '3em',
                  }}
                >
                  <p style={{ fontSize: '0.6em', fontWeight: 650 }}>{c}</p>
                  <p
                    style={{
                      fontSize: '0.42em',
                      fontWeight: 600,
                      marginTop: '0.3em',
                      opacity: 0.8,
                    }}
                  >
                    Shop now →
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      );
      break;
    }
    case 'mono':
      hero = (
        <div style={{ textAlign: 'center', padding: '1.5em 0.5em' }}>
          {eyebrow(template.name, muted)}
          {title(s.brandColor, phone ? 1.8 : 2.8, { lineHeight: 0.88, margin: '0.3em 0' })}
          <div
            style={{
              width: '2em',
              height: '0.15em',
              background: s.accentColor,
              margin: '0.5em auto',
              borderRadius: 999,
            }}
          />
          {subtitle(muted, 'center')}
          {cta(undefined, undefined, '0.5em')}
          {photo(hero1, {
            width: '50%',
            aspectRatio: '1',
            borderRadius: 9999,
            margin: '0.8em auto 0',
            boxShadow: `0 2em 5em -1em ${mix(s.accentColor, 50, 'transparent')}`,
            border: `1px solid ${tint(s.textColor, 14)}`,
          })}
        </div>
      );
      break;
    case 'atelier': {
      const rule = <span style={{ flex: 1, height: 1, background: tint(s.textColor, 25) }} />;
      const words = template.sample.heroTitle.split(' ');
      hero = (
        <div>
          <div
            className="flex items-center"
            style={{ ...eyebrowStyle, color: muted, gap: '0.8em' }}
          >
            <span>Collection</span>
            {rule}
            {phone ? null : <span>{template.name}</span>}
            <span>Lookbook</span>
          </div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1.3fr_1fr] items-center'}
            style={{ gap: '1.2em', marginTop: '0.9em' }}
          >
            <div>
              <p
                style={{
                  ...heading,
                  color: s.brandColor,
                  fontSize: phone ? '2em' : '2.9em',
                  lineHeight: 0.9,
                  fontWeight: 400,
                  margin: 0,
                  textWrap: 'balance',
                }}
              >
                {words.length > 1 ? `${words.slice(0, -1).join(' ')} ` : ''}
                <em>{words[words.length - 1]}</em>
              </p>
              <div className="flex" style={{ gap: '0.8em', marginTop: '0.9em' }}>
                <span
                  style={{
                    flex: 'none',
                    width: '1.6em',
                    height: 1,
                    marginTop: '0.75em',
                    background: s.accentColor,
                  }}
                />
                <div>
                  {subtitle(s.textColor, 'left', {
                    fontFamily: FONTS[s.headingFont],
                    fontStyle: 'italic',
                    fontSize: '0.66em',
                    margin: 0,
                  })}
                  {cta()}
                </div>
              </div>
            </div>
            <div className="relative" style={{ padding: '0 0 1.8em 1.4em' }}>
              <div
                className="absolute overflow-hidden"
                style={{ top: '-0.7em', right: 0, width: '38%', aspectRatio: '1' }}
              >
                <Img src={extra(2)} square priority={priority} />
              </div>
              {photo(hero1, {
                aspectRatio: '4 / 5',
                marginRight: '14%',
                zIndex: 1,
                maxHeight: phone ? '12em' : undefined,
              })}
              <div
                className="absolute overflow-hidden"
                style={{
                  left: 0,
                  bottom: 0,
                  zIndex: 2,
                  width: '44%',
                  aspectRatio: '3 / 4',
                  border: `0.3em solid ${s.backgroundColor}`,
                  boxShadow: '0 0.9em 1.8em -0.8em rgb(0 0 0 / 0.45)',
                }}
              >
                <Img src={extra(1)} square priority={priority} />
              </div>
            </div>
          </div>
          <div
            className={`grid ${phone ? 'grid-cols-2' : 'grid-cols-3'}`}
            style={{ gap: '0 1em', marginTop: '1.1em' }}
          >
            {categories.slice(0, phone ? 2 : 3).map((c, i) => (
              <p
                key={c}
                className="flex items-baseline"
                style={{
                  borderTop: `1px solid ${tint(s.textColor, 30)}`,
                  gap: '0.5em',
                  margin: 0,
                  padding: '0.5em 0',
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS[s.headingFont],
                    fontStyle: 'italic',
                    fontSize: '1em',
                    color: tint(s.textColor, 45),
                  }}
                >
                  0{i + 1}
                </span>
                <span className="truncate" style={{ fontSize: '0.52em', fontWeight: 550 }}>
                  {c}
                </span>
              </p>
            ))}
          </div>
        </div>
      );
      break;
    }
    case 'gallery': {
      const wallLabel = (
        <div
          style={{
            background: mix('#ffffff', 55, s.backgroundColor),
            boxShadow: '0 0.6em 1.4em -0.9em rgb(0 0 0 / 0.4)',
            border: `1px solid ${tint(s.textColor, 8)}`,
            padding: '0.7em',
            fontSize: '0.5em',
            lineHeight: 1.45,
            color: muted,
          }}
        >
          <span style={{ display: 'block', fontWeight: 700, color: s.textColor }}>
            Featured piece
          </span>
          <span style={{ display: 'block' }}>{template.name}</span>
          <span style={{ display: 'block', marginTop: '0.5em', textDecoration: 'underline' }}>
            View the collection
          </span>
        </div>
      );
      hero = (
        <div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1fr_1.55fr] items-center'}
            style={{ gap: '1.6em' }}
          >
            <div>
              {eyebrow('Now on view', muted)}
              {title(s.brandColor, phone ? 1.5 : 1.85, { fontWeight: 400, marginTop: '0.5em' })}
              <div
                style={{ width: '1.6em', height: 1, background: s.textColor, marginTop: '0.9em' }}
              />
              {subtitle(muted)}
              {cta()}
            </div>
            <div className="flex items-end" style={{ gap: '0.9em' }}>
              <div
                style={{
                  flex: 1,
                  maxWidth: phone ? '13em' : '12em',
                  margin: '0 auto',
                  background: s.textColor,
                  padding: '0.3em',
                  boxShadow: '0 1.6em 2.6em -1.4em rgb(0 0 0 / 0.55)',
                }}
              >
                <div
                  style={{
                    background: mix('#ffffff', 55, s.backgroundColor),
                    padding: '1.1em',
                    boxShadow: 'inset 0 0.1em 0.3em rgb(0 0 0 / 0.18)',
                  }}
                >
                  {photo(hero1, { aspectRatio: '4 / 5' })}
                </div>
              </div>
              {phone ? null : (
                <div style={{ width: '6.5em', marginBottom: '1em' }}>{wallLabel}</div>
              )}
            </div>
          </div>
          <div
            className="flex items-baseline"
            style={{
              gap: '1.2em',
              marginTop: '1.4em',
              paddingTop: '0.7em',
              borderTop: `1px solid ${tint(s.textColor, 14)}`,
            }}
          >
            {eyebrow('Rooms', muted)}
            {categories.slice(0, phone ? 2 : 3).map((c, i) => (
              <span key={c} className="truncate" style={{ fontSize: '0.55em' }}>
                <span style={{ color: muted, marginRight: '0.4em' }}>0{i + 1}</span>
                {c}
              </span>
            ))}
          </div>
        </div>
      );
      break;
    }
    case 'cinema': {
      const frames = [hero1, extra(1), extra(2), extra(3), extra(4), extra(1)];
      const sprockets: CSSProperties = {
        height: '0.3em',
        background:
          'repeating-linear-gradient(to right, transparent 0 0.3em, rgb(255 255 255 / 0.18) 0.3em 0.7em, transparent 0.7em 1em)',
      };
      hero = (
        <div style={{ margin: `0 -${pad}em`, background: '#000', paddingTop: '0.9em' }}>
          <div
            className="relative flex overflow-hidden"
            style={{
              aspectRatio: phone ? undefined : '2.39 / 1',
              minHeight: phone ? '14em' : '12em',
              background: '#0b0b0e',
            }}
          >
            <div style={fill}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background:
                  'linear-gradient(to top, rgb(0 0 0 / 0.92), rgb(0 0 0 / 0.35) 55%, rgb(0 0 0 / 0.5))',
              }}
            />
            <div
              style={{
                ...fill,
                background: 'radial-gradient(ellipse at center, transparent 45%, rgb(0 0 0 / 0.7))',
              }}
            />
            <div
              className="relative flex w-full flex-col"
              style={{ padding: `0.9em ${pad + 0.3}em 1.1em` }}
            >
              <div
                className="flex items-center justify-between"
                style={{ ...eyebrowStyle, color: 'rgb(244 244 245 / 0.7)' }}
              >
                <span className="flex items-center" style={{ gap: '0.5em' }}>
                  <span
                    style={{
                      width: '0.6em',
                      height: '0.6em',
                      borderRadius: 99,
                      background: s.accentColor,
                    }}
                  />
                  Now showing
                </span>
                <span>{template.name}</span>
              </div>
              <div style={{ marginTop: 'auto' }}>
                {title('#f4f4f5', phone ? 1.8 : 2.6, { lineHeight: 0.9, fontWeight: 700 })}
                <div
                  className="flex items-end justify-between"
                  style={{
                    gap: '1em',
                    marginTop: '0.7em',
                    paddingTop: '0.6em',
                    borderTop: '1px solid rgb(255 255 255 / 0.2)',
                  }}
                >
                  {subtitle('#f4f4f5', 'left', { margin: 0 })}
                  {phone ? null : cta('#ffffff', '#111111', '0')}
                </div>
              </div>
            </div>
          </div>
          <div className="overflow-hidden" style={{ padding: '0.45em 0' }}>
            <div style={sprockets} />
            <div className="flex" style={{ gap: '0.35em', padding: '0.35em 0' }}>
              {frames.map((src, i) => (
                <div
                  key={i}
                  className="relative shrink-0 overflow-hidden"
                  style={{
                    width: phone ? '5em' : '5.6em',
                    aspectRatio: '16 / 10',
                    borderRadius: r,
                    opacity: 0.8,
                  }}
                >
                  <Img src={src} square priority={priority} />
                </div>
              ))}
            </div>
            <div style={sprockets} />
          </div>
        </div>
      );
      break;
    }
    case 'magazine': {
      const hairline = `1px solid ${tint(s.textColor, 22)}`;
      const lines = (
        <div>
          {eyebrow('Inside', muted)}
          <div style={{ marginTop: '0.4em', borderTop: hairline }}>
            {categories.slice(0, 3).map((c, i) => (
              <div key={c} style={{ borderBottom: hairline, padding: '0.45em 0' }}>
                <p style={{ ...eyebrowStyle, color: s.accentColor }}>0{i + 1}</p>
                <p
                  className="truncate"
                  style={{
                    ...heading,
                    textTransform: 'uppercase',
                    fontSize: '0.8em',
                    fontWeight: 600,
                    margin: '0.15em 0 0',
                  }}
                >
                  {c}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
      hero = (
        <div>
          <div
            className="flex justify-between"
            style={{
              ...eyebrowStyle,
              color: muted,
              borderBottom: `1px solid ${s.textColor}`,
              paddingBottom: '0.45em',
            }}
          >
            <span>Issue N° 01</span>
            <span>This month</span>
          </div>
          <p
            className="truncate text-center"
            style={{
              ...heading,
              textTransform: 'uppercase',
              letterSpacing: '-0.03em',
              color: s.brandColor,
              fontSize: phone ? '2.6em' : '4.2em',
              fontWeight: 700,
              lineHeight: 0.85,
              margin: '0.15em 0 0',
            }}
          >
            {template.name}
          </p>
          <div
            style={{
              height: '0.25em',
              borderTop: `1px solid ${s.textColor}`,
              borderBottom: `1px solid ${s.textColor}`,
              marginTop: '0.4em',
            }}
          />
          <div
            className={phone ? 'grid' : 'grid grid-cols-[1fr_1.45fr_1fr]'}
            style={{ gap: '1em', marginTop: '0.8em' }}
          >
            {phone ? null : (
              <div className="flex flex-col">
                {eyebrow('Cover story', s.accentColor)}
                {title(s.brandColor, 1.3, { fontWeight: 500 })}
                {subtitle(s.textColor, 'left', {
                  fontFamily: FONTS[s.headingFont],
                  fontStyle: 'italic',
                })}
                <div style={{ marginTop: 'auto' }}>{cta()}</div>
              </div>
            )}
            <div className="relative overflow-hidden" style={{ aspectRatio: '4 / 5' }}>
              <div style={fill}>
                <Img src={hero1} priority={priority} />
              </div>
              <span
                className="absolute grid place-items-center text-center"
                style={{
                  top: '0.5em',
                  left: '0.5em',
                  width: '2.6em',
                  height: '2.6em',
                  borderRadius: 999,
                  background: s.accentColor,
                  color: onAccent,
                  fontSize: '0.5em',
                  fontWeight: 800,
                  lineHeight: 1.1,
                }}
              >
                N° 01
              </span>
              <span
                className="absolute"
                style={{
                  right: '0.5em',
                  bottom: '0.5em',
                  width: '2.6em',
                  height: '1.3em',
                  border: '0.2em solid #fff',
                  background:
                    'repeating-linear-gradient(to right, #111 0 0.12em, #fff 0.12em 0.24em, #111 0.24em 0.3em, #fff 0.3em 0.45em)',
                }}
              />
            </div>
            {phone ? (
              <div>
                {title(s.brandColor, 1.4, { fontWeight: 500 })}
                {cta()}
              </div>
            ) : (
              lines
            )}
          </div>
          <div
            className="flex items-baseline"
            style={{
              gap: '1.2em',
              marginTop: '1em',
              paddingTop: '0.5em',
              borderTop: `0.12em solid ${s.textColor}`,
            }}
          >
            <span
              style={{
                ...heading,
                textTransform: 'uppercase',
                fontSize: '0.75em',
                fontWeight: 600,
              }}
            >
              Contents
            </span>
            {categories.slice(0, phone ? 2 : 3).map((c, i) => (
              <span key={c} className="truncate" style={{ fontSize: '0.55em' }}>
                <span style={{ color: s.accentColor, marginRight: '0.4em' }}>
                  {String(i * 8 + 6).padStart(2, '0')}
                </span>
                {c}
              </span>
            ))}
          </div>
        </div>
      );
      break;
    }
    case 'studio': {
      const stage = mix(s.accentColor, 14, s.backgroundColor);
      hero = (
        <div
          className={`relative overflow-hidden ${phone ? 'grid' : 'grid grid-cols-[1fr_1.1fr] items-center'}`}
          style={{
            gap: '1.2em',
            padding: '1.6em',
            borderRadius: '1.6em',
            background: `radial-gradient(55% 55% at 68% 38%, rgb(255 255 255 / 0.7), transparent 72%), linear-gradient(to top, ${mix(s.accentColor, 22, s.backgroundColor)}, ${stage} 45%)`,
          }}
        >
          <div>
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, phone ? 1.6 : 2.1, { fontWeight: 700 })}
            {subtitle(s.textColor)}
            <div className="flex flex-wrap" style={{ gap: '0.35em', marginTop: '0.9em' }}>
              {categories.slice(0, 3).map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center"
                  style={{
                    gap: '0.4em',
                    padding: '0.4em 0.8em',
                    borderRadius: 999,
                    background: tint(s.backgroundColor, 80),
                    border: `1px solid ${tint(s.textColor, 12)}`,
                    fontSize: '0.5em',
                    fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      width: '0.5em',
                      height: '0.5em',
                      borderRadius: 99,
                      background: s.accentColor,
                    }}
                  />
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div className="relative mx-auto" style={{ width: phone ? '80%' : '100%' }}>
            {photo(hero1, {
              aspectRatio: '1',
              borderRadius: '1.3em',
              boxShadow: '0 1.6em 2.4em -1.4em rgb(0 0 0 / 0.45)',
            })}
            <div
              style={{
                height: '0.8em',
                width: '80%',
                margin: '-0.2em auto 0',
                background: 'radial-gradient(closest-side, rgb(0 0 0 / 0.28), transparent)',
              }}
            />
            <div
              className="relative overflow-hidden"
              style={{
                height: '2em',
                marginTop: '-0.3em',
                opacity: 0.25,
                borderRadius: '1.3em 1.3em 0 0',
                maskImage: 'linear-gradient(to bottom, #000, transparent 85%)',
              }}
            >
              <div
                className="absolute"
                style={{ left: 0, right: 0, top: 0, aspectRatio: '1', transform: 'scaleY(-1)' }}
              >
                <Img src={hero1} priority={priority} />
              </div>
            </div>
            <div
              className="absolute flex items-center"
              style={{
                right: phone ? '-0.4em' : '-0.8em',
                bottom: '2.6em',
                gap: '0.5em',
                padding: '0.5em',
                borderRadius: '0.8em',
                background: s.backgroundColor,
                boxShadow: '0 0.9em 1.8em -0.9em rgb(0 0 0 / 0.4)',
                border: `1px solid ${tint(s.textColor, 8)}`,
              }}
            >
              <span
                className="block overflow-hidden"
                style={{ width: '2.2em', height: '2.2em', borderRadius: '0.5em', flex: 'none' }}
              >
                <Img src={extra(1)} square priority={priority} />
              </span>
              <div>
                <p style={{ ...eyebrowStyle, fontSize: '0.42em', color: s.accentColor }}>
                  In the spotlight
                </p>
                {cta(undefined, undefined, '0.35em')}
              </div>
            </div>
          </div>
        </div>
      );
      break;
    }
    case 'slideshow': {
      const arrow = (side: 'left' | 'right') => (
        <span
          className="absolute grid place-items-center"
          style={{
            [side]: '0.8em',
            top: '50%',
            transform: `translateY(-50%) ${side === 'left' ? 'scaleX(-1)' : ''}`,
            width: '1.8em',
            height: '1.8em',
            borderRadius: 999,
            background: 'rgb(255 255 255 / 0.85)',
            color: '#111',
          }}
        >
          <Icon name="arrow" size={0.8} />
        </span>
      );
      hero = (
        <div
          className="relative flex items-center justify-center overflow-hidden"
          style={{
            margin: `0 -${pad}em`,
            minHeight: phone ? '13em' : '16em',
            background: '#111',
            textAlign: 'center',
          }}
        >
          <div style={fill}>
            <Img src={hero1} priority={priority} />
          </div>
          <div style={{ ...fill, background: 'rgb(0 0 0 / 0.35)' }} />
          {phone ? null : arrow('left')}
          {phone ? null : arrow('right')}
          <div className="relative" style={{ padding: '1em 3em', color: '#fff' }}>
            {eyebrow(template.name, 'rgb(255 255 255 / 0.85)')}
            {title('#ffffff', phone ? 1.6 : 2.3)}
            {subtitle('#ffffff', 'center')}
            {cta('#ffffff', '#111111')}
          </div>
          <div className="absolute flex" style={{ bottom: '0.8em', gap: '0.3em' }}>
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                style={{
                  width: '1.4em',
                  height: '0.22em',
                  borderRadius: 999,
                  background: d === 0 ? '#fff' : 'rgb(255 255 255 / 0.5)',
                }}
              />
            ))}
          </div>
        </div>
      );
      break;
    }
    case 'promo': {
      const promoCard = (label: string, n: number, bg: string) => (
        <div
          key={label}
          className="grid grid-cols-2 items-center overflow-hidden"
          style={{ background: bg, borderRadius: r, minHeight: '5.6em' }}
        >
          <div style={{ padding: '0.7em' }}>
            <p
              style={{
                ...heading,
                fontSize: '0.7em',
                fontWeight: 700,
                margin: 0,
                color: s.textColor,
              }}
            >
              {label}
            </p>
            <p
              style={{
                fontSize: '0.45em',
                fontWeight: 650,
                marginTop: '0.5em',
                color: s.accentColor,
              }}
            >
              Shop now →
            </p>
          </div>
          {photo(extra(n), { height: '100%', minHeight: '5.6em' })}
        </div>
      );
      hero = (
        <div
          className={phone ? 'grid' : 'grid'}
          style={{ gridTemplateColumns: phone ? '1fr' : '1.9fr 1fr', gap: '0.6em' }}
        >
          <div
            className="relative flex items-center overflow-hidden"
            style={{ borderRadius: r, minHeight: '11.8em', background: s.surfaceColor }}
          >
            <div style={fill}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background: `linear-gradient(to right, ${s.backgroundColor}, ${mix(s.backgroundColor, 70, 'transparent')}, transparent)`,
              }}
            />
            <div className="relative" style={{ padding: '1.2em', maxWidth: '60%' }}>
              {eyebrow(template.name, s.accentColor)}
              {title(s.brandColor, phone ? 1.5 : 1.9)}
              {subtitle(muted)}
              {cta()}
            </div>
          </div>
          {phone ? null : (
            <div className="grid" style={{ gap: '0.6em' }}>
              {promoCard(categories[0] ?? 'New in', 1, mix(s.accentColor, 16, s.backgroundColor))}
              {promoCard(
                categories[1] ?? 'Best sellers',
                2,
                mix(s.brandColor, 10, s.backgroundColor),
              )}
            </div>
          )}
        </div>
      );
      break;
    }
    case 'circles':
      hero = (
        <div>
          <div
            className={phone ? 'grid' : 'grid grid-cols-2 items-center'}
            style={{
              background: s.surfaceColor,
              borderRadius: '1.6em',
              padding: '1.3em 1.4em',
              gap: '1em',
            }}
          >
            <div>
              {eyebrow(template.name, s.accentColor)}
              {title(s.brandColor, phone ? 1.6 : 2.1)}
              {subtitle(muted)}
              {cta()}
            </div>
            {phone ? null : (
              <div
                className="relative"
                style={{ width: '78%', aspectRatio: '1', margin: '0 auto' }}
              >
                <div
                  style={{
                    ...fill,
                    transform: 'translate(0.5em, 0.5em)',
                    borderRadius: 999,
                    background: tint(s.accentColor, 25),
                  }}
                />
                {photo(hero1, {
                  ...fill,
                  position: 'absolute',
                  borderRadius: 999,
                  border: `0.35em solid ${s.backgroundColor}`,
                })}
              </div>
            )}
          </div>
          <div className="flex justify-center" style={{ gap: '1em', marginTop: '0.9em' }}>
            {categories.slice(0, phone ? 3 : 5).map((c, i) => (
              <div key={c} style={{ width: '3.6em', textAlign: 'center' }}>
                {photo(extra(i + 1), {
                  aspectRatio: '1',
                  borderRadius: 999,
                  border: `1px solid ${tint(s.textColor, 12)}`,
                })}
                <p
                  className="truncate"
                  style={{ fontSize: '0.45em', fontWeight: 650, marginTop: '0.5em' }}
                >
                  {c}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    case 'launch':
      hero = (
        <div
          className={phone ? 'grid' : 'grid grid-cols-2 items-center'}
          style={{
            borderRadius: '1.4em',
            padding: '1.6em 1.5em',
            gap: '1em',
            background: `radial-gradient(90% 120% at 85% 40%, ${tint(s.accentColor, 38)}, transparent 60%), linear-gradient(160deg, ${s.surfaceColor}, ${s.backgroundColor})`,
            border: `1px solid ${tint(s.textColor, 10)}`,
          }}
        >
          <div>
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, phone ? 1.7 : 2.3)}
            {subtitle(s.textColor)}
            <div className="flex" style={{ gap: '0.4em', marginTop: '0.9em' }}>
              <span style={button(s.accentColor, onAccent)}>{s.heroCta}</span>
              <span
                style={{
                  ...buttonBase,
                  border: `1px solid ${tint(s.textColor, 30)}`,
                  color: s.textColor,
                }}
              >
                Collections
              </span>
            </div>
            <div className="flex flex-wrap" style={{ gap: '0.3em', marginTop: '0.9em' }}>
              {categories.slice(0, 3).map((c) => (
                <span
                  key={c}
                  style={{
                    fontSize: '0.42em',
                    fontWeight: 650,
                    padding: '0.35em 0.9em',
                    borderRadius: 999,
                    border: `1px solid ${tint(s.textColor, 22)}`,
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
          {phone ? null : (
            <div
              className="relative"
              style={{ width: '70%', aspectRatio: '4 / 5', margin: '0 auto' }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-1em',
                  borderRadius: 999,
                  background: tint(s.accentColor, 35),
                  filter: 'blur(1.5em)',
                }}
              />
              {photo(hero1, {
                ...fill,
                position: 'absolute',
                borderRadius: '1.2em',
                transform: 'rotate(3deg)',
                boxShadow: '0 2em 3em -1.5em rgb(0 0 0 / 0.8)',
              })}
            </div>
          )}
        </div>
      );
      break;
    case 'float':
      hero = (
        <div className="relative">
          {photo(hero1, { borderRadius: '1.4em', minHeight: phone ? '11em' : '15em' })}
          <div
            className={phone ? 'relative' : 'absolute'}
            style={{
              left: '1em',
              bottom: '1em',
              margin: phone ? '-3em 0.8em 0' : undefined,
              maxWidth: phone ? undefined : '52%',
              background: s.backgroundColor,
              borderRadius: '1em',
              padding: '1em 1.1em',
              boxShadow: '0 1.5em 3em -1.5em rgb(0 0 0 / 0.45)',
            }}
          >
            {eyebrow(template.name, s.accentColor)}
            {title(s.brandColor, phone ? 1.4 : 1.7)}
            {subtitle(muted)}
            {cta()}
          </div>
          {phone ? null : (
            <div
              className="absolute flex items-center"
              style={{
                top: '0.9em',
                right: '0.9em',
                gap: '0.5em',
                padding: '0.35em 0.8em 0.35em 0.35em',
                background: s.backgroundColor,
                borderRadius: '0.8em',
                boxShadow: '0 1em 2em -1em rgb(0 0 0 / 0.5)',
              }}
            >
              {photo(extra(1), { width: '2.2em', height: '2.2em', borderRadius: '0.5em' })}
              <div>
                <p style={{ ...eyebrowStyle, fontSize: '0.4em', color: s.accentColor }}>New in</p>
                <p style={{ fontSize: '0.5em', fontWeight: 650, margin: '0.2em 0 0' }}>
                  Shop the latest →
                </p>
              </div>
            </div>
          )}
        </div>
      );
      break;
    case 'colorblock':
      hero = (
        <div
          className="relative overflow-hidden"
          style={{
            margin: `0 -${pad}em`,
            background: s.accentColor,
            color: onAccent,
            padding: `1.6em ${pad + 0.4}em`,
          }}
        >
          <p
            className="absolute whitespace-nowrap"
            style={{
              ...heading,
              left: 0,
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
              fontSize: '5em',
              fontWeight: 800,
              lineHeight: 1,
              margin: 0,
              color: 'transparent',
              WebkitTextStroke: `1px ${onAccent}`,
              opacity: 0.3,
            }}
          >
            {template.name}
          </p>
          <div
            className={phone ? 'relative grid' : 'relative grid grid-cols-2 items-center'}
            style={{ gap: '1em' }}
          >
            <div>
              {title('currentColor', phone ? 1.7 : 2.3)}
              {subtitle('currentColor')}
              {cta()}
            </div>
            {phone
              ? null
              : photo(hero1, {
                  width: '78%',
                  aspectRatio: '1',
                  margin: '0 auto',
                  borderRadius: '1.2em',
                  transform: 'rotate(-3deg)',
                  border: `0.35em solid ${mix(s.backgroundColor, 85, 'transparent')}`,
                  boxShadow: '0 2em 3em -1.5em rgb(0 0 0 / 0.55)',
                })}
          </div>
        </div>
      );
      break;
    case 'festive': {
      const arch = (src: string, style?: CSSProperties) =>
        photo(src, {
          aspectRatio: '3 / 4',
          borderRadius: '999em 999em 0.8em 0.8em',
          boxShadow: '0 1.2em 2em -1.2em rgb(0 0 0 / 0.5)',
          ...style,
        });
      const motif = (bottom: boolean) => (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            [bottom ? 'bottom' : 'top']: 0,
            height: '0.5em',
            opacity: 0.7,
            background: `radial-gradient(circle at 50% ${bottom ? '100%' : '0'}, ${s.accentColor} 0.32em, transparent 0.34em) 0 0 / 1em 0.5em repeat-x`,
          }}
        />
      );
      hero = (
        <div
          className="relative overflow-hidden"
          style={{
            margin: `0 -${pad}em`,
            background: mix(s.accentColor, 8, s.backgroundColor),
            padding: `1.6em ${pad + 0.6}em 1.6em`,
          }}
        >
          {motif(false)}
          <div
            className="grid items-center"
            style={{ gridTemplateColumns: phone ? '1fr' : '1fr 1.3fr 1fr', gap: '1.2em' }}
          >
            {phone ? null : arch(hero1)}
            <div style={{ textAlign: 'center' }}>
              {eyebrow(`✦ ${template.name} ✦`, s.accentColor)}
              {title(s.brandColor, phone ? 1.6 : 1.9, { fontWeight: 500 })}
              <p style={{ color: s.accentColor, margin: '0.5em 0 0', fontSize: '0.7em' }}>
                ── ✦ ──
              </p>
              {subtitle(muted, 'center')}
              <div className="flex justify-center">{cta()}</div>
              {phone ? arch(hero1, { width: '60%', margin: '1em auto 0' }) : null}
            </div>
            {phone ? null : arch(extra(1), { marginTop: '2.4em' })}
          </div>
          <div className="flex justify-center" style={{ gap: '0.8em', marginTop: '1.2em' }}>
            {categories.slice(0, 3).map((c, i) => (
              <div key={c} style={{ textAlign: 'center' }}>
                {arch(extra(i + 2), {
                  width: '3.4em',
                  aspectRatio: '4 / 5',
                  boxShadow: `0 0 0 0.15em ${tint(s.accentColor, 45)}`,
                })}
                <span style={{ fontSize: '0.45em', fontWeight: 650 }}>{c}</span>
              </div>
            ))}
          </div>
          {motif(true)}
        </div>
      );
      break;
    }
    case 'panorama':
      hero = (
        <div>
          <div
            className="relative flex items-end justify-center overflow-hidden"
            style={{
              borderRadius: r,
              aspectRatio: phone ? '4 / 3' : '21 / 9',
              background: '#111',
              textAlign: 'center',
            }}
          >
            <div style={fill}>
              <Img src={hero1} priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background:
                  'linear-gradient(to top, rgb(0 0 0 / 0.65), rgb(0 0 0 / 0.15), transparent)',
              }}
            />
            <div className="relative" style={{ padding: '0 1.5em 1.2em', color: '#fff' }}>
              {title('#ffffff', phone ? 1.5 : 2)}
              {subtitle('#ffffff', 'center')}
              {cta('#ffffff', '#111111')}
            </div>
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${phone ? 2 : 3}, 1fr)`,
              gap: '0.6em',
              marginTop: '0.6em',
            }}
          >
            {categories.slice(0, phone ? 2 : 3).map((c, i) => (
              <div key={c}>
                {photo(extra(i + 1), { aspectRatio: '4 / 3', borderRadius: r })}
                <div
                  className="flex justify-between"
                  style={{ marginTop: '0.4em', alignItems: 'baseline' }}
                >
                  <span style={{ ...heading, fontSize: '0.6em', fontWeight: 700 }}>{c}</span>
                  <span style={{ ...eyebrowStyle, fontSize: '0.4em', color: s.accentColor }}>
                    Shop →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    case 'collage':
      hero = phone ? (
        <div className="grid" style={{ gap: '0.5em' }}>
          {photo(hero1, { aspectRatio: '4 / 3', borderRadius: r })}
          <div
            style={{ background: s.brandColor, color: onBrand, borderRadius: r, padding: '1em' }}
          >
            {title('currentColor', 1.5)}
            {subtitle('currentColor')}
            {cta(onBrand, s.brandColor)}
          </div>
        </div>
      ) : (
        <div
          className="grid"
          style={{ gridTemplateColumns: 'repeat(4, 1fr)', gridAutoRows: '6.4em', gap: '0.5em' }}
        >
          {photo(hero1, { gridRow: 'span 2', borderRadius: r })}
          <div
            style={{
              gridColumn: 'span 2',
              background: s.brandColor,
              color: onBrand,
              borderRadius: r,
              padding: '0.9em 1.1em',
            }}
          >
            {title('currentColor', 1.6, { marginTop: 0 })}
            {cta(onBrand, s.brandColor, '0.6em')}
          </div>
          {photo(extra(1), { borderRadius: r })}
          {photo(extra(2), { gridColumn: 'span 2', borderRadius: r })}
          <div
            className="flex flex-col justify-end"
            style={{
              background: s.accentColor,
              color: onAccent,
              borderRadius: r,
              padding: '0.7em',
            }}
          >
            <p style={{ ...heading, fontSize: '0.7em', fontWeight: 700, margin: 0 }}>
              {categories[0] ?? 'New in'}
            </p>
            <p style={{ fontSize: '0.45em', fontWeight: 650, marginTop: '0.3em' }}>Shop now →</p>
          </div>
        </div>
      );
      break;
    case 'glow': {
      const words = template.sample.heroTitle.trim().split(' ');
      const last = words.pop() ?? '';
      hero = (
        <div
          className="relative overflow-hidden"
          style={{
            margin: `0 -${pad}em`,
            background: mix(s.accentColor, 9, s.backgroundColor),
            padding: `1.6em ${pad + 0.6}em 2em`,
          }}
        >
          <p
            className="absolute whitespace-nowrap"
            style={{
              ...heading,
              left: 0,
              right: 0,
              top: '0.2em',
              textAlign: 'center',
              fontSize: '5em',
              lineHeight: 1,
              margin: 0,
              color: s.brandColor,
              opacity: 0.06,
            }}
          >
            {template.name}
          </p>
          <div
            className={phone ? 'relative grid' : 'relative grid grid-cols-2 items-center'}
            style={{ gap: '1.4em' }}
          >
            <div>
              <span
                className="inline-flex items-center"
                style={{
                  gap: '0.4em',
                  padding: '0.2em 0.7em 0.2em 0.2em',
                  borderRadius: 999,
                  background: s.backgroundColor,
                  fontSize: '0.45em',
                  fontWeight: 650,
                  boxShadow: '0 0.2em 0.6em -0.2em rgb(0 0 0 / 0.2)',
                }}
              >
                <span
                  className="block overflow-hidden"
                  style={{ width: '1.8em', height: '1.8em', borderRadius: 999 }}
                >
                  <Img src={extra(2)} square priority={priority} />
                </span>
                Just in · {template.name} →
              </span>
              <p
                style={{
                  ...heading,
                  color: s.brandColor,
                  fontSize: phone ? '1.8em' : '2.4em',
                  lineHeight: 1.02,
                  fontWeight: 700,
                  margin: '0.45em 0 0',
                }}
              >
                {words.join(' ')} <em style={{ color: s.accentColor, fontWeight: 400 }}>{last}</em>
              </p>
              {subtitle(muted)}
              <div className="flex items-center" style={{ gap: '0.4em', marginTop: '0.9em' }}>
                <span style={button(s.brandColor, onBrand)}>
                  {s.heroCta}
                  <Icon name="arrow" size={1.05} />
                </span>
                <span
                  style={{
                    ...buttonBase,
                    border: `1px solid ${tint(s.textColor, 25)}`,
                    color: s.textColor,
                  }}
                >
                  Explore
                </span>
              </div>
              <div
                className="flex"
                style={{
                  gap: '0.7em',
                  marginTop: '1em',
                  paddingTop: '0.7em',
                  borderTop: `1px solid ${tint(s.textColor, 12)}`,
                }}
              >
                {categories.slice(0, 3).map((c, i) => (
                  <span key={c} className="flex items-center" style={{ gap: '0.35em' }}>
                    <span
                      className="block overflow-hidden"
                      style={{ width: '1.5em', height: '1.5em', borderRadius: 999 }}
                    >
                      <Img src={extra(i + 1)} square priority={priority} />
                    </span>
                    <span style={{ fontSize: '0.45em', fontWeight: 650 }}>{c}</span>
                  </span>
                ))}
              </div>
            </div>
            {phone ? null : (
              <div className="relative" style={{ width: '82%', marginLeft: 'auto' }}>
                {photo(hero1, {
                  aspectRatio: '4 / 5',
                  borderRadius: '999px 999px 1.2em 1.2em',
                  boxShadow: '0 2.5em 4em -2.5em rgb(0 0 0 / 0.55)',
                })}
                <svg
                  viewBox="0 0 120 120"
                  className="absolute"
                  style={{
                    top: '-0.7em',
                    right: '-0.7em',
                    width: '3.6em',
                    height: '3.6em',
                    color: onAccent,
                  }}
                >
                  <circle cx="60" cy="60" r="60" fill={s.accentColor} />
                  <path
                    id={`ring-${template.id}`}
                    d="M60 18a42 42 0 1 1 0 84a42 42 0 1 1 0-84"
                    fill="none"
                  />
                  <text
                    fill="currentColor"
                    style={{ fontSize: 11, fontWeight: 650, letterSpacing: '0.2em' }}
                  >
                    <textPath href={`#ring-${template.id}`}>
                      SHOP THE EDIT · SHOP THE EDIT ·
                    </textPath>
                  </text>
                  <path
                    d="M52 60h16m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    fill="none"
                  />
                </svg>
                <div
                  className="absolute flex items-center"
                  style={{
                    left: '-1em',
                    bottom: '-0.8em',
                    gap: '0.5em',
                    padding: '0.35em 0.9em 0.35em 0.35em',
                    background: s.backgroundColor,
                    borderRadius: '0.8em',
                    boxShadow: '0 1em 2em -1em rgb(0 0 0 / 0.5)',
                  }}
                >
                  {photo(extra(1), { width: '2.4em', height: '2.4em', borderRadius: '0.5em' })}
                  <div>
                    <p style={{ ...eyebrowStyle, fontSize: '0.38em', color: s.accentColor }}>
                      Featured
                    </p>
                    <p style={{ fontSize: '0.5em', fontWeight: 650, margin: '0.2em 0 0' }}>
                      Shop the collection
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      );
      break;
    }
    case 'board': {
      const words = template.sample.heroTitle.trim().split(' ');
      const last = words.pop() ?? '';
      const card: CSSProperties = { borderRadius: '1.1em', padding: '0.9em' };
      hero = (
        <div style={{ background: s.surfaceColor, borderRadius: '1.5em', padding: '1.4em 1.1em' }}>
          <div style={{ textAlign: 'center' }}>
            <span
              style={{
                ...eyebrowStyle,
                display: 'inline-block',
                fontSize: '0.42em',
                color: s.accentColor,
                background: s.backgroundColor,
                padding: '0.4em 0.9em',
                borderRadius: 999,
              }}
            >
              {template.name}
            </span>
            <p
              style={{
                ...heading,
                color: s.brandColor,
                fontSize: phone ? '1.6em' : '2.1em',
                lineHeight: 1.05,
                fontWeight: 700,
                margin: '0.4em 0 0',
              }}
            >
              {words.join(' ')}
              <br />
              <em style={{ fontWeight: 400 }}>{last}</em>
            </p>
            {subtitle(muted, 'center')}
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: phone ? '1fr' : 'repeat(3, 1fr)',
              gap: '0.5em',
              marginTop: '1em',
            }}
          >
            <div
              className="flex flex-col justify-between"
              style={{ ...card, background: s.brandColor, color: onBrand, gap: '0.8em' }}
            >
              <div className="flex justify-between" style={{ gap: '0.5em' }}>
                <div>
                  <p style={{ ...eyebrowStyle, fontSize: '0.38em', opacity: 0.75 }}>Collection</p>
                  <p
                    style={{ ...heading, fontSize: '0.8em', fontWeight: 700, margin: '0.3em 0 0' }}
                  >
                    {categories[0] ?? 'All products'}
                  </p>
                </div>
                {photo(extra(1), {
                  width: '2.6em',
                  height: '2.6em',
                  borderRadius: '0.6em',
                  flex: 'none',
                })}
              </div>
              <span
                style={{
                  ...button(onBrand, s.brandColor),
                  alignSelf: 'flex-start',
                  fontSize: '0.45em',
                }}
              >
                Shop now →
              </span>
            </div>
            {phone ? null : (
              <div
                style={{
                  ...card,
                  background: s.backgroundColor,
                  border: `1px solid ${tint(s.textColor, 8)}`,
                }}
              >
                <p style={{ ...eyebrowStyle, fontSize: '0.38em', color: s.accentColor }}>Browse</p>
                {categories.slice(1, 4).map((c, i) => (
                  <div
                    key={c}
                    className="flex items-center justify-between"
                    style={{
                      padding: '0.45em 0',
                      borderTop: i ? `1px solid ${tint(s.textColor, 10)}` : 0,
                      fontSize: '0.55em',
                      fontWeight: 650,
                    }}
                  >
                    <span className="truncate">{c}</span>
                    <span
                      className="grid place-items-center"
                      style={{
                        width: '1.6em',
                        height: '1.6em',
                        borderRadius: 999,
                        background: s.surfaceColor,
                      }}
                    >
                      <Icon name="arrow" size={0.8} />
                    </span>
                  </div>
                ))}
              </div>
            )}
            {phone ? null : (
              <div
                className="relative flex items-end overflow-hidden"
                style={{ ...card, minHeight: '7em', background: '#111' }}
              >
                <div style={fill}>
                  <Img src={hero1} priority={priority} />
                </div>
                <div
                  style={{
                    ...fill,
                    background: 'linear-gradient(to top, rgb(0 0 0 / 0.7), transparent)',
                  }}
                />
                <div className="relative">
                  <p style={{ ...eyebrowStyle, fontSize: '0.38em', color: '#fff' }}>Our pick</p>
                  {cta('#ffffff', '#111111', '0.4em')}
                </div>
              </div>
            )}
            <div
              className="flex items-center"
              style={{
                ...card,
                gridColumn: phone ? undefined : 'span 3',
                background: s.accentColor,
                color: onAccent,
                gap: '0.7em',
              }}
            >
              {photo(extra(2), {
                width: '2.4em',
                height: '2.4em',
                borderRadius: 999,
                flex: 'none',
              })}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ ...heading, fontSize: '0.7em', fontWeight: 700, margin: 0 }}>
                  {template.name}
                </p>
                <p
                  className="truncate"
                  style={{ fontSize: '0.45em', opacity: 0.85, margin: '0.2em 0 0' }}
                >
                  {s.heroSubtitle}
                </p>
              </div>
              <span
                style={{
                  ...buttonBase,
                  borderRadius: 999,
                  background: onAccent,
                  color: s.accentColor,
                  fontSize: '0.45em',
                }}
              >
                Shop all →
              </span>
            </div>
          </div>
        </div>
      );
      break;
    }
    default:
      // minimal: one large photo with the headline set into its lower corner.
      hero = (
        <div
          className="relative flex items-end overflow-hidden"
          style={{
            borderRadius: `calc(${r} * 1.6)`,
            minHeight: phone ? '13em' : '14em',
            background: '#111',
          }}
        >
          <div style={fill}>
            <Img src={hero1} priority={priority} />
          </div>
          <div
            style={{
              ...fill,
              background:
                'linear-gradient(to top right, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.2), transparent)',
            }}
          />
          <div className="relative" style={{ padding: '1.4em 1.5em', maxWidth: '75%' }}>
            {title('#ffffff', phone ? 1.6 : 2.1)}
            {subtitle('#ffffff')}
            {cta('#ffffff', '#111111')}
          </div>
        </div>
      );
  }

  const trustBar = (
    <div
      className="grid grid-cols-3"
      style={{
        marginTop: `${pad}em`,
        borderTop: `1px solid ${tint(s.textColor, 10)}`,
        borderBottom: `1px solid ${tint(s.textColor, 10)}`,
      }}
    >
      {(
        [
          ['lock', s.trustItem1],
          ['truck', s.trustItem2],
          ['chat', s.trustItem3],
        ] as const
      )
        .slice(0, phone ? 2 : 3)
        .map(([icon, label], i) => (
          <span
            key={icon}
            className="flex items-center justify-center"
            style={{
              gap: '0.45em',
              padding: '0.55em 0.3em',
              borderLeft: i ? `1px solid ${tint(s.textColor, 10)}` : 0,
              gridColumn: phone && i === 1 ? 'span 2' : undefined,
            }}
          >
            <span
              className="grid place-items-center"
              style={{
                width: '1.5em',
                height: '1.5em',
                borderRadius: 999,
                background: tint(s.accentColor, 14),
                color: s.accentColor,
              }}
            >
              <Icon name={icon} size={0.8} />
            </span>
            <span className="truncate" style={{ fontSize: '0.52em', fontWeight: 550 }}>
              {label}
            </span>
          </span>
        ))}
    </div>
  );

  const columns = phone ? 2 : tiles;
  const card = (i: number) => {
    const product = sampleProduct(ind, i + 1 + offset);
    const sale = i === 1;
    const imageBox = (
      <div
        className="relative"
        style={{ aspectRatio: RATIOS[s.imageRatio], borderRadius: r, overflow: 'hidden' }}
      >
        <Img src={productPhoto(ind, i + 1 + offset)} square priority={priority} />
        {sale ? (
          <span
            className="absolute"
            style={{
              left: '0.5em',
              top: '0.5em',
              background: s.accentColor,
              color: onAccent,
              fontSize: '0.5em',
              fontWeight: 700,
              padding: '0.3em 0.7em',
              borderRadius: 999,
              letterSpacing: '0.04em',
            }}
          >
            SALE
          </span>
        ) : null}
      </div>
    );
    const caption = (color: string) => (
      <div style={{ marginTop: '0.55em', color }}>
        <p
          className="truncate"
          style={{ fontSize: '0.62em', fontWeight: 550, margin: 0, lineHeight: 1.35 }}
        >
          {product.name}
        </p>
        <p style={{ fontSize: '0.62em', fontWeight: 700, margin: '0.15em 0 0' }}>
          {sale ? (
            <>
              <span style={{ color: s.cardStyle === 'overlay' ? color : s.accentColor }}>
                {money(Math.round(product.price * 0.8))}
              </span>{' '}
              <span style={{ opacity: 0.55, textDecoration: 'line-through', fontWeight: 500 }}>
                {money(product.price)}
              </span>
            </>
          ) : (
            money(product.price)
          )}
        </p>
      </div>
    );
    switch (s.cardStyle) {
      case 'overlay':
        return (
          <div key={i} className="relative">
            {imageBox}
            <div
              className="absolute inset-x-0 bottom-0"
              style={{
                padding: '0.2em 0.6em 0.6em',
                borderRadius: `0 0 ${r} ${r}`,
                background: 'linear-gradient(to top, rgb(0 0 0 / 0.7), transparent)',
              }}
            >
              {caption('#ffffff')}
            </div>
          </div>
        );
      case 'framed':
        return (
          <div key={i} style={{ background: s.surfaceColor, borderRadius: r, padding: '0.45em' }}>
            {imageBox}
            <div style={{ padding: '0 0.2em 0.15em' }}>{caption(s.textColor)}</div>
          </div>
        );
      case 'bordered':
        return (
          <div
            key={i}
            style={{
              border: `1px solid ${tint(s.textColor, 14)}`,
              borderRadius: r,
              padding: '0.35em 0.35em 0.55em',
            }}
          >
            {imageBox}
            <div style={{ padding: '0 0.2em' }}>{caption(s.textColor)}</div>
          </div>
        );
      case 'shadow':
        return (
          <div
            key={i}
            style={{
              boxShadow: '0 0.35em 1.1em -0.2em rgb(0 0 0 / 0.16)',
              borderRadius: r,
              background: s.backgroundColor,
              padding: '0.35em 0.35em 0.6em',
            }}
          >
            {imageBox}
            <div style={{ padding: '0 0.25em' }}>{caption(s.textColor)}</div>
          </div>
        );
      default:
        return (
          <div key={i}>
            {imageBox}
            {caption(s.textColor)}
          </div>
        );
    }
  };

  const logo = (
    <span
      style={{
        ...heading,
        color: s.brandColor,
        fontSize: '1.1em',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {template.name}
    </span>
  );
  const nav = (
    <span className="flex" style={{ gap: '1.3em', fontSize: '0.6em', fontWeight: 550 }}>
      {['Shop all', ...categories.slice(0, 2), 'About'].map((n) => (
        <span key={n} style={{ whiteSpace: 'nowrap' }}>
          {n}
        </span>
      ))}
    </span>
  );
  const icons = (
    <span className="flex items-center" style={{ gap: '0.8em' }}>
      <Icon name="user" />
      <span className="relative flex">
        <Icon name="bag" />
        <span
          className="absolute grid place-items-center"
          style={{
            right: '-0.45em',
            top: '-0.35em',
            width: '1em',
            height: '1em',
            borderRadius: 999,
            background: s.accentColor,
            color: onAccent,
            fontSize: '0.5em',
            fontWeight: 700,
          }}
        >
          2
        </span>
      </span>
    </span>
  );
  const searchPill = (
    <span
      className="flex items-center"
      style={{
        gap: '0.45em',
        width: '9em',
        padding: '0.35em 0.7em',
        borderRadius: 999,
        background: s.surfaceColor,
        color: muted,
      }}
    >
      <Icon name="search" size={0.75} />
      <span style={{ fontSize: '0.55em' }}>Search</span>
    </span>
  );

  // The rest of the homepage, in the storefront's default section order.
  const sectionTitle = (text: string, label: string) => (
    <div style={{ marginTop: `${pad * 1.5}em`, marginBottom: '0.7em' }}>
      {eyebrow(label, muted)}
      <p
        style={{
          ...heading,
          fontSize: '1em',
          fontWeight: 700,
          margin: '0.2em 0 0',
          lineHeight: 1.1,
        }}
      >
        {text}
      </p>
    </div>
  );
  const belowProducts = fullPage ? (
    <>
      {sectionTitle('Collections', 'Shop by category')}
      <div className="grid grid-cols-3" style={{ gap: `${pad * 0.7}em` }}>
        {categories.slice(0, 3).map((name, i) => (
          <div
            key={name}
            className="relative flex items-end overflow-hidden"
            style={{ aspectRatio: '4 / 5', borderRadius: r, background: s.surfaceColor }}
          >
            <div style={fill}>
              <Img src={productPhoto(ind, i + 2 + offset)} square priority={priority} />
            </div>
            <div
              style={{
                ...fill,
                background: 'linear-gradient(to top, rgb(0 0 0 / 0.65), transparent 55%)',
              }}
            />
            <span
              className="relative truncate"
              style={{ color: '#ffffff', fontSize: '0.7em', fontWeight: 650, padding: '0.8em' }}
            >
              {name}
            </span>
          </div>
        ))}
      </div>
      <div
        className="grid grid-cols-2 items-stretch overflow-hidden"
        style={{ marginTop: `${pad * 1.5}em`, background: s.surfaceColor, borderRadius: r }}
      >
        {photo(hero1, { minHeight: '11em' })}
        <div className="flex flex-col justify-center" style={{ padding: '1.4em' }}>
          {eyebrow('Our story', muted)}
          <p
            style={{
              ...heading,
              color: s.brandColor,
              fontSize: '1.2em',
              fontWeight: 700,
              lineHeight: 1.1,
              margin: '0.3em 0 0',
            }}
          >
            Made with care
          </p>
          <p style={{ fontSize: '0.58em', lineHeight: 1.6, margin: '0.8em 0 0', opacity: 0.75 }}>
            Tell shoppers who you are, what you make and why it matters.
          </p>
        </div>
      </div>
      <div
        className="text-center"
        style={{
          background: s.brandColor,
          color: onBrand,
          borderRadius: r,
          marginTop: `${pad * 1.5}em`,
          padding: '1.6em 1.2em',
        }}
      >
        <p style={{ ...heading, fontSize: '1.1em', fontWeight: 700, margin: 0 }}>
          {s.newsletterTitle}
        </p>
        <div className="flex justify-center" style={{ gap: '0.35em', marginTop: '0.8em' }}>
          <span
            style={{
              background: s.backgroundColor,
              borderRadius: r,
              color: muted,
              fontSize: '0.55em',
              padding: '0.6em 1em',
              width: '20em',
              textAlign: 'left',
            }}
          >
            Email address
          </span>
          <span style={button(onBrand, s.brandColor)}>Subscribe</span>
        </div>
      </div>
    </>
  ) : null;
  const footerDark = s.footerStyle === 'dark';
  const footer = fullPage ? (
    <div
      style={{
        background: footerDark ? s.textColor : s.surfaceColor,
        color: footerDark ? s.backgroundColor : s.textColor,
        padding: `${pad * 1.2}em ${pad}em`,
      }}
    >
      {s.footerStyle === 'simple' ? (
        <p className="flex justify-between" style={{ fontSize: '0.56em', margin: 0 }}>
          <span style={{ fontWeight: 700 }}>{template.name}</span>
          <span style={{ opacity: 0.7 }}>Shop · About · Contact</span>
        </p>
      ) : (
        <div className="grid grid-cols-4" style={{ gap: '1em', fontSize: '0.56em' }}>
          <p style={{ fontWeight: 700, margin: 0 }}>{template.name}</p>
          {[
            ['Shop', ...categories.slice(0, 2)],
            ['Help', 'Shipping', 'Returns'],
            ['About', 'Our story', 'Contact'],
          ].map(([head, ...links]) => (
            <div key={head}>
              <p style={{ fontWeight: 650, margin: 0 }}>{head}</p>
              {links.map((link) => (
                <p key={link} style={{ margin: '0.5em 0 0', opacity: 0.7 }}>
                  {link}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  ) : null;

  let header: ReactNode;
  if (phone) {
    header = (
      <div className="flex items-center justify-between" style={{ padding: `0.9em ${pad}em` }}>
        <span className="flex flex-col" style={{ gap: '0.22em' }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: '1.1em', height: '0.12em', background: s.textColor }} />
          ))}
        </span>
        {logo}
        {icons}
      </div>
    );
  } else if (s.headerStyle === 'inline') {
    header = (
      <div
        className="flex items-center justify-between"
        style={{ padding: `0.9em ${pad}em`, gap: '1.5em' }}
      >
        <span className="flex items-center" style={{ gap: '2em' }}>
          {logo}
          {nav}
        </span>
        <span className="flex items-center" style={{ gap: '1em' }}>
          {searchPill}
          {icons}
        </span>
      </div>
    );
  } else {
    header = (
      <div
        style={{
          padding: `0.9em ${pad}em 0.75em`,
          borderBottom: s.headerStyle === 'stacked' ? `1px solid ${tint(s.textColor, 12)}` : 0,
          marginBottom: s.headerStyle === 'stacked' ? '0.9em' : '0.2em',
        }}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <span style={{ color: muted }}>
            <Icon name="search" />
          </span>
          {logo}
          <span className="justify-self-end">{icons}</span>
        </div>
        <div className="flex justify-center" style={{ marginTop: '0.7em', color: muted }}>
          {nav}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      // A scaled-down picture of a store: decorative (WCAG 1.4.3 exempts it), skipped by a11y scans.
      data-decorative=""
      className={`overflow-hidden select-none ${className}`}
      style={{
        background: s.backgroundColor,
        color: s.textColor,
        fontFamily: FONTS[s.font],
        fontSize: typeof scale === 'number' ? `${scale}px` : scale,
        lineHeight: 1.4,
      }}
    >
      <div
        className="truncate text-center"
        style={{
          background: s.brandColor,
          color: onBrand,
          fontSize: '0.56em',
          fontWeight: 550,
          padding: '0.55em 1em',
          letterSpacing: '0.03em',
        }}
      >
        {template.sample.announcement}
      </div>
      {header}
      <div style={{ padding: `0 ${pad}em ${pad}em` }}>
        {hero}
        {trustBar}
        <div
          className="flex items-end justify-between"
          style={{ marginTop: `${pad * 1.2}em`, marginBottom: '0.7em' }}
        >
          <div>
            {eyebrow('Just landed', muted)}
            <p
              style={{
                ...heading,
                fontSize: '1em',
                fontWeight: 700,
                margin: '0.2em 0 0',
                lineHeight: 1.1,
              }}
            >
              {s.featuredTitle}
            </p>
          </div>
          <span
            className="flex items-center"
            style={{ gap: '0.3em', fontSize: '0.58em', fontWeight: 600, color: muted }}
          >
            View all <Icon name="arrow" size={1} />
          </span>
        </div>
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: `${pad * 0.7}em`,
          }}
        >
          {Array.from({ length: phone ? 4 : tiles * 2 }, (_, i) => card(i))}
        </div>
        {belowProducts}
      </div>
      {footer}
    </div>
  );
}
