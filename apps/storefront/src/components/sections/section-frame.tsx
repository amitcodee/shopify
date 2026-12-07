import {
  contrastingText,
  isPlainDesign,
  type SectionDesign,
  type ThemeSettings,
} from '@repo/contracts';
import type { CSSProperties, ReactNode } from 'react';

const DARK_BAND = '#111827';
const LIGHT_BAND = '#ffffff';

const PADDING: Record<SectionDesign['padding'], string> = {
  none: 'py-0',
  sm: 'py-6 sm:py-8',
  md: 'py-10 sm:py-14',
  lg: 'py-14 sm:py-20',
  xl: 'py-20 sm:py-28',
};

const SPACING: Record<SectionDesign['spacing'], string> = {
  none: 'section-space-none',
  sm: 'section-space-sm',
  md: '',
  lg: 'section-space-lg',
};

const HIDE: Record<SectionDesign['hideOn'], string> = {
  none: '',
  mobile: 'max-sm:hidden',
  desktop: 'sm:hidden',
};

/** The band's background color, or null when the section sits on the page. */
function bandColor(design: SectionDesign, theme: ThemeSettings): string | null {
  switch (design.background) {
    case 'surface':
      return theme.surfaceColor;
    case 'brand':
      return theme.brandColor;
    case 'accent':
      return theme.accentColor;
    case 'dark':
      return DARK_BAND;
    case 'light':
      return LIGHT_BAND;
    case 'custom':
      return design.color || null;
    default:
      return design.imageUrl ? DARK_BAND : null;
  }
}

/**
 * Theme variables inside a band, so every component in it (greys, buttons, cards) recolors
 * itself: text readable on the band, and brand buttons that do not vanish into a brand band.
 * All inputs are schema-validated hex colors.
 */
function bandVars(design: SectionDesign, theme: ThemeSettings, bg: string): CSSProperties {
  const overImage = Boolean(design.imageUrl) && design.overlay >= 25;
  const autoText =
    design.background === 'surface'
      ? theme.textColor
      : overImage || design.background === 'none'
        ? '#ffffff'
        : contrastingText(bg);
  const text =
    design.textColor === 'light' ? '#ffffff' : design.textColor === 'dark' ? '#18181b' : autoText;
  const vars: Record<string, string> = {
    '--store-bg': bg,
    '--store-text': text,
    backgroundColor: bg,
    color: text,
  };
  // A brand (or accent) band: buttons take the band's text color and its color as their text.
  if (design.background === 'brand') {
    vars['--store-brand'] = text;
    vars['--store-brand-contrast'] = theme.brandColor;
  } else if (design.background === 'accent') {
    vars['--store-brand'] = text;
    vars['--store-brand-contrast'] = theme.accentColor;
    vars['--store-accent'] = text;
    vars['--store-accent-contrast'] = theme.accentColor;
  } else if (
    contrastingText(theme.brandColor) === contrastingText(bg) &&
    text !== theme.textColor
  ) {
    // A dark brand on a dark band (or light on light): use the band's text color instead.
    vars['--store-brand'] = text;
    vars['--store-brand-contrast'] = bg;
  }
  return vars as CSSProperties;
}

const SPACE_ABOVE: Record<SectionDesign['spaceAbove'], string> = {
  none: '',
  sm: 'section-above-sm',
  md: 'section-above-md',
  lg: 'section-above-lg',
};

/** Side space of an edge-to-edge section whose content reaches the screen sides. */
const GUTTER: Record<Exclude<SectionDesign['gutter'], 'page'>, string> = {
  none: 'px-0',
  sm: 'px-3 sm:px-4',
  md: 'px-4 sm:px-8 lg:px-12',
  lg: 'px-6 sm:px-14 lg:px-24',
};

const RADIUS: Record<Exclude<SectionDesign['radius'], 'auto'>, string> = {
  none: '0',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2.5rem',
};

const SHADOW: Record<Exclude<SectionDesign['shadow'], 'none'>, string> = {
  sm: '0 2px 12px -2px rgb(0 0 0 / 0.12)',
  lg: '0 28px 60px -24px rgb(0 0 0 / 0.38)',
};

/** Text color for a section with no band: only when the merchant picked one. */
function plainTextVars(design: SectionDesign): CSSProperties {
  const text =
    design.textColor === 'custom'
      ? design.textHex
      : design.textColor === 'light'
        ? '#ffffff'
        : design.textColor === 'dark'
          ? '#18181b'
          : '';
  return text ? ({ '--store-text': text, color: text } as CSSProperties) : {};
}

/**
 * Wraps a homepage block or section in its design: an optional background band (theme color,
 * custom color or photo with an overlay), border, corners, shadow, inner and outer spacing,
 * width (narrow column, page column or edge to edge), text color and the screens it shows on.
 * A plain design renders the content untouched. All values are schema-validated enums or hex
 * colors, so nothing here can inject CSS.
 */
export function SectionFrame({
  id,
  design,
  theme,
  children,
}: {
  id: string;
  design: SectionDesign | undefined;
  theme: ThemeSettings;
  children: ReactNode;
}) {
  if (!design || isPlainDesign(design)) return <div data-section={id}>{children}</div>;
  const bg = bandColor(design, theme);
  const full = design.width === 'full';
  const framed = Boolean(bg) || design.border !== 'none' || design.shadow !== 'none';
  const outer = [SPACING[design.spacing], SPACE_ABOVE[design.spaceAbove], HIDE[design.hideOn]]
    .filter(Boolean)
    .join(' ');

  const style: CSSProperties = {
    ...(bg ? bandVars(design, theme, bg) : plainTextVars(design)),
  };
  if (design.textColor === 'custom' && design.textHex) {
    Object.assign(style, { '--store-text': design.textHex, color: design.textHex });
  }
  if (design.border !== 'none') {
    const line =
      design.borderColor || 'color-mix(in oklab, var(--store-text, #18181b) 16%, transparent)';
    const width = `${design.borderWidth}px`;
    const sides =
      design.border === 'box'
        ? ['Top', 'Right', 'Bottom', 'Left']
        : design.border === 'both'
          ? ['Top', 'Bottom']
          : [design.border === 'top' ? 'Top' : 'Bottom'];
    for (const side of sides) {
      Object.assign(style, {
        [`border${side}Width`]: width,
        [`border${side}Style`]: 'solid',
        [`border${side}Color`]: line,
      });
    }
  }
  // Corners: rounded like the theme inside the page, square across the screen.
  const sideBorders =
    design.border === 'top' || design.border === 'bottom' || design.border === 'both';
  if (design.radius !== 'auto') {
    style.borderRadius = full ? 0 : RADIUS[design.radius];
  }
  if (design.shadow !== 'none') style.boxShadow = SHADOW[design.shadow];
  const roundAuto =
    design.radius === 'auto' && !full && !sideBorders && (Boolean(bg) || design.border === 'box');

  // Inner space: "md" means automatic (medium inside a band or border, none without).
  const padding = framed || design.padding !== 'md' ? PADDING[design.padding] : '';
  const content = full
    ? design.gutter === 'page'
      ? 'store-container'
      : GUTTER[design.gutter]
    : framed && (Boolean(bg) || design.border === 'box' || design.shadow !== 'none')
      ? 'px-5 sm:px-10 lg:px-14'
      : '';
  const narrow = design.width === 'narrow' ? 'mx-auto max-w-3xl' : '';

  return (
    <div
      data-section={id}
      className={`section-frame ${framed ? 'section-band-wrap' : ''} ${outer}`.trim()}
    >
      <div
        className={[
          bg ? 'theme-band' : '',
          framed ? 'section-band' : '',
          'relative isolate',
          bg || design.radius !== 'auto' || design.shadow !== 'none' ? 'overflow-hidden' : '',
          full ? 'section-bleed' : '',
          full && design.gutter === 'none' ? 'section-flat' : '',
          roundAuto ? 'section-rounded' : '',
          narrow,
        ]
          .filter(Boolean)
          .join(' ')}
        style={style}
      >
        {design.imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- merchant upload */}
            <img
              src={design.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 -z-10 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-black"
              style={{ opacity: design.overlay / 100 }}
            />
          </>
        ) : null}
        {padding || content ? (
          <div className={`${padding} ${content}`.trim()}>{children}</div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
