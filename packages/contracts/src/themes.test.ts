import { describe, expect, it } from 'vitest';
import { themeInputSchema } from './settings.js';
import {
  applyThemeTemplate,
  defaultTemplateFor,
  findThemeTemplate,
  THEME_INDUSTRIES,
  THEME_STYLES,
  TEMPLATE_LOOKS,
  THEME_TEMPLATES,
} from './themes.js';

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('theme templates', () => {
  it('offers a curated catalog of exactly 100 templates, with unique ids and names', () => {
    expect(THEME_TEMPLATES).toHaveLength(100);
    for (const i of THEME_INDUSTRIES) expect(defaultTemplateFor(i.id)?.premium).toBeNull();
    const uses = new Map<string, number>();
    for (const t of THEME_TEMPLATES) uses.set(t.style, (uses.get(t.style) ?? 0) + 1);
    expect(Math.max(...uses.values())).toBeLessThanOrEqual(3);
    expect(new Set(THEME_TEMPLATES.map((t) => t.id)).size).toBe(THEME_TEMPLATES.length);
    expect(new Set(THEME_TEMPLATES.map((t) => t.name)).size).toBe(THEME_TEMPLATES.length);
  });

  it('every template is a valid theme with readable colors', () => {
    for (const t of THEME_TEMPLATES) {
      expect(themeInputSchema.safeParse({ preset: t.preset, settings: t.settings }).success).toBe(
        true,
      );
      const { textColor, backgroundColor, surfaceColor, brandColor } = t.settings;
      expect(contrast(textColor, backgroundColor), `${t.id} text`).toBeGreaterThanOrEqual(7);
      expect(contrast(textColor, surfaceColor), `${t.id} text on surface`).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(brandColor, backgroundColor), `${t.id} brand`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('applying a template keeps the merchant’s own words', () => {
    const template = findThemeTemplate('beauty-arch');
    expect(template?.name).toBe('Dew');
    const current = { ...THEME_TEMPLATES[0]!.settings, heroTitle: 'My shop', announcement: '' };
    const applied = applyThemeTemplate(template!, current);
    expect(applied.preset).toBe('split');
    expect(applied.settings.heroTitle).toBe('My shop');
    expect(applied.settings.template).toBe('beauty-arch');
    expect(applied.settings.headerStyle).toBe('centered');
    expect(applied.settings.announcement).toBe('');

    // Sections, words and links stay the merchant's.
    const custom = {
      ...current,
      showNewsletter: false,
      trustItem1: 'Ships in 24h',
      socialInstagram: 'https://instagram.com/shop',
      heroCta: 'Browse',
    };
    const restyled = applyThemeTemplate(findThemeTemplate('electronics-launch')!, custom).settings;
    expect(restyled).toMatchObject({
      showNewsletter: false,
      trustItem1: 'Ships in 24h',
      socialInstagram: 'https://instagram.com/shop',
      heroCta: 'Browse',
      cardStyle: 'framed',
      template: 'electronics-launch',
    });
    expect(defaultTemplateFor('pets')?.id).toBe('pets-circles');
    expect(defaultTemplateFor('nope')).toBeUndefined();
  });
});

describe('template copy', () => {
  it('replaces text that came from another template but keeps the merchant’s own', () => {
    const electronics = findThemeTemplate('electronics-catalog')!;
    const books = findThemeTemplate('books-promo')!;
    const fromElectronics = applyThemeTemplate(electronics, THEME_TEMPLATES[0]!.settings).settings;
    const restyled = applyThemeTemplate(books, {
      ...fromElectronics,
      heroCta: 'Visit us',
    }).settings;
    expect(restyled.heroSubtitle).toBe(books.settings.heroSubtitle);
    expect(restyled.featuredTitle).toBe(books.settings.featuredTitle);
    expect(restyled.heroCta).toBe('Visit us');
  });
});

describe('theme settings', () => {
  it('accepts https social links only', () => {
    const parse = (socialInstagram: string) =>
      themeInputSchema.safeParse({ preset: 'minimal', settings: { socialInstagram } }).success;
    expect(parse('https://instagram.com/shop')).toBe(true);
    expect(parse('')).toBe(true);
    expect(parse('javascript:alert(1)')).toBe(false);
    expect(parse('http://instagram.com/shop')).toBe(false);
    expect(parse('https://')).toBe(false);
  });

  it('puts every style in exactly one look, each with a real sample template', () => {
    const grouped = TEMPLATE_LOOKS.flatMap((look) => [...look.styles]);
    const used = [...new Set(THEME_TEMPLATES.map((t) => t.style as string))];
    expect([...grouped].sort()).toEqual(used.sort());
    for (const look of TEMPLATE_LOOKS) expect(findThemeTemplate(look.sample)).toBeDefined();
  });
});
