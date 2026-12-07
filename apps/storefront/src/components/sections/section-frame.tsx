import { contrastingText, type SectionDesign, type ThemeSettings } from '@repo/contracts';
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

/**
 * Wraps a homepage block or section in its design: an optional background band (theme color,
 * custom color or photo with an overlay), inner spacing, full width, space after it and the
 * screens it shows on. A plain design renders the content untouched.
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
  if (!design) return <div data-section={id}>{children}</div>;
  const bg = bandColor(design, theme);
  const outer = `${SPACING[design.spacing]} ${HIDE[design.hideOn]}`.trim();
  if (!bg) {
    return (
      <div data-section={id} className={outer || undefined}>
        {children}
      </div>
    );
  }
  const full = design.width === 'full';
  return (
    <div data-section={id} className={`section-band-wrap ${outer}`}>
      <div
        className={`theme-band section-band relative isolate overflow-hidden ${
          full ? 'section-bleed' : 'section-rounded'
        }`}
        style={bandVars(design, theme, bg)}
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
        <div
          className={`${PADDING[design.padding]} ${
            full ? 'store-container' : 'px-5 sm:px-10 lg:px-14'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
