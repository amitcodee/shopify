import { THEME_PREVIEW_PARAM, THEME_TEMPLATES, type ThemeTemplate } from '@repo/contracts';
import {
  Arrow,
  Breadcrumbs,
  buttonPrimary,
  buttonSecondary,
  container,
  CtaBand,
  display,
  Eyebrow,
  lead,
  paper,
  SectionHeading,
  textLink,
} from './page-parts';
import { inr, TemplateCard } from './template-card';
import { TemplateThumb } from '@repo/template-preview';
import { demoStoreUrl, signupUrl } from './urls';

const FONT_NAMES: Record<string, string> = {
  system: 'System sans-serif',
  serif: 'Classic serif',
  rounded: 'Rounded sans-serif',
  mono: 'Monospace',
  slab: 'Slab serif',
  humanist: 'Humanist sans-serif',
  geometric: 'Geometric sans-serif',
  condensed: 'Condensed sans-serif',
};

/** The homepage hero each design style draws (see the storefront's `Hero`). */
const LAYOUTS: Record<string, string> = {
  glow: 'Glow — layered editorial hero with an arched portrait and floating product card',
  board: 'Board — split serif headline over a board of collection cards',
  slideshow: 'Slideshow — full-width photo slides with centered type',
  promo: 'Promo grid — a large banner beside two collection promos',
  circles: 'Category circles — a round product photo and circular collection links',
  launch: 'Launch — a dark product-launch hero with quick links',
  float: 'Floating cards — a big photo with the headline on a floating card',
  colorblock: 'Color block — a vivid band with a giant outlined wordmark',
  panorama: 'Panorama — a wide banner over three collection cards',
  collage: 'Collage — an asymmetric photo collage around a headline block',
  minimal: 'Minimal — one large photo, headline in the corner',
  bold: 'Bold — a full-color hero block',
  classic: 'Classic — centered headline over a photo strip',
  split: 'Split — headline beside a featured image',
  fullbleed: 'Full bleed — edge-to-edge hero image',
  editorial: 'Editorial — magazine-style cover',
  catalog: 'Catalog — a banner beside collection tiles',
  banner: 'Banner — a gradient banner hero',
  noir: 'Noir — a dimmed, centered full-width photo',
  bento: 'Bento — a feature card beside pastel collection tiles',
  market: 'Market — a deal banner, offer panels and a tall photo tile',
  fresh: 'Fresh — a curved color band with category cards',
  poster: 'Poster — oversized type above a photo strip',
  luxe: 'Luxe — a wide soft-faded photo and round collection chips',
  rail: 'Department — a category rail beside a banner and offer tiles',
  mosaic: 'Mosaic — a checkerboard of photos and color blocks',
  showroom: 'Showroom — pieces on a gallery wall with captions',
  arch: 'Arch — stepped arched photo frames on a warm panel',
  spotlight: 'Spotlight — one glowing product center stage on a dark page',
  duo: 'Duo — an edge-to-edge split of photo and color',
  lookbook: 'Lookbook — a staggered strip of tall captioned photos',
  ticker: 'Ticker — a moving headline band over a big photo',
  pop: 'Pop — tilted photo cards and a round sticker',
  swiss: 'Swiss — a strict grid with numbered collections',
  atelier: 'Atelier — oversized serif headline, a layered photo collage and numbered collections',
  gallery: 'Gallery — one framed hero piece with a museum-style caption',
  cinema: 'Cinema — a letterboxed widescreen hero and a scrolling film-strip reel',
  magazine: 'Magazine — a magazine cover with a masthead, issue number and cover lines',
  studio: 'Studio — one hero product on a colored stage with feature chips',
  vitrine: 'Vitrine — frosted glass panels over a background photo',
  cascade: 'Cascade — layered product cards fanning out with depth shadows',
  wave: 'Wave — a wave divider separating a color hero from floating cards',
  marquee: 'Marquee — scrolling photo strip under bold condensed headlines',
  stack: 'Stack — alternating full-width color bands stacked vertically',
  mono: 'Mono — one product centered on a dark stage with oversized serif type',
};

const words = {
  radius: {
    none: 'Square',
    small: 'Slightly rounded',
    medium: 'Rounded',
    large: 'Very rounded',
    pill: 'Pill-shaped',
  },
  buttonStyle: { solid: 'Solid', outline: 'Outlined', soft: 'Soft tint' },
  headerStyle: {
    inline: 'Logo and menu on one row',
    centered: 'Centered logo',
    stacked: 'Logo above the menu',
  },
  cardStyle: {
    plain: 'Plain',
    bordered: 'Bordered',
    shadow: 'Raised with a shadow',
    overlay: 'Captions over the image',
    framed: 'Framed on a tinted panel',
  },
  imageRatio: { square: 'Square', portrait: 'Portrait (4:5)', landscape: 'Landscape (4:3)' },
  density: { compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious' },
  footerStyle: { simple: 'Simple', columns: 'Columns', dark: 'Dark band' },
} as const;

function Row({
  template,
  title,
  id,
  items,
}: {
  template: ThemeTemplate;
  title: string;
  id: string;
  items: ThemeTemplate[];
}) {
  return (
    <section aria-labelledby={id} className="py-16 sm:py-20">
      <div className={container}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id={id} title={title} size="md" />
          <a
            href={`/templates/${template.industry}`}
            className={`group inline-flex items-center gap-1 text-sm ${textLink}`}
          >
            See all <Arrow />
          </a>
        </div>
        <ul className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((t) => (
            <li key={t.id}>
              <TemplateCard
                template={t}
                size="sm"
                headingLevel="h3"
                demoStoreUrl={demoStoreUrl}
                signupUrl={signupUrl}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** `/templates/[id]`: one template with its design choices and related templates. */
export function TemplateDetail({ template }: { template: ThemeTemplate }) {
  const s = template.settings;
  const sameIndustry = THEME_TEMPLATES.filter(
    (t) => t.industry === template.industry && t.id !== template.id,
  ).slice(0, 4);
  const swatches: [string, string][] = [
    ['Brand', s.brandColor],
    ['Accent', s.accentColor],
    ['Background', s.backgroundColor],
    ['Surface', s.surfaceColor],
    ['Text', s.textColor],
  ];
  const tokens: [string, string][] = [
    ['Homepage layout', LAYOUTS[template.style] ?? template.styleLabel],
    ['Body font', FONT_NAMES[s.font] ?? s.font],
    [
      'Heading font',
      `${FONT_NAMES[s.headingFont] ?? s.headingFont}${s.headingCase === 'uppercase' ? ', uppercase' : ''}`,
    ],
    ['Header', words.headerStyle[s.headerStyle]],
    ['Product cards', words.cardStyle[s.cardStyle]],
    ['Product images', words.imageRatio[s.imageRatio]],
    ['Product columns', `${s.gridColumns} on wide screens`],
    ['Corners', words.radius[s.radius]],
    ['Buttons', words.buttonStyle[s.buttonStyle]],
    ['Spacing', words.density[s.density]],
    ['Footer', words.footerStyle[s.footerStyle]],
  ];
  const previewUrl = `${demoStoreUrl}/?${THEME_PREVIEW_PARAM}=${template.id}`;

  return (
    <>
      <section className={`relative isolate overflow-hidden ${paper}`}>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-[70%]"
          style={{
            background: `linear-gradient(to bottom, transparent, color-mix(in srgb, ${s.accentColor} 18%, transparent))`,
          }}
        />
        <div className={`${container} pt-10 sm:pt-14`}>
          <Breadcrumbs
            items={[
              { label: 'Templates', href: '/templates' },
              { label: template.industryLabel, href: `/templates/${template.industry}` },
              { label: template.name },
            ]}
          />
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
            <div>
              <Eyebrow>
                {template.industryLabel} · {template.styleLabel}
              </Eyebrow>
              <h1 className={`mt-5 text-mk-fg ${display}`}>{template.name}</h1>
            </div>
            <div>
              <p className={`text-mk-muted ${lead}`}>{template.description}</p>
              {template.premium ? (
                <p className="mt-4 text-sm leading-6 text-mk-fg-soft">
                  <span className="font-semibold text-mk-fg">
                    Premium · {inr(template.premium.price)} one-time
                  </span>{' '}
                  for your store, inclusive of all taxes. It unlocks this design for every industry.
                  Start your free trial, preview it on your own products, and buy it from{' '}
                  <span className="font-medium">Settings → Theme</span> when you are ready.
                </p>
              ) : null}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href={`${signupUrl}?template=${template.id}`} className={buttonPrimary}>
                  Start with this template
                </a>
                <a href={previewUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
                  Preview on demo store<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop and phone previews. */}
        <div aria-hidden="true" className={`${container} relative mt-14 pb-16 sm:mt-16 sm:pb-24`}>
          <div className="relative mx-auto max-w-6xl">
            <div className="overflow-hidden rounded-2xl bg-mk-surface shadow-[0_50px_100px_-40px_rgb(15_23_42/0.55)] ring-1 ring-mk-line md:mr-24 lg:mr-32">
              <div className="flex items-center gap-3 border-b border-mk-line bg-mk-surface px-4 py-2.5">
                <span className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-mk-surface-2" />
                  <span className="size-2.5 rounded-full bg-mk-surface-2" />
                  <span className="size-2.5 rounded-full bg-mk-surface-2" />
                </span>
                <span className="mx-auto w-full max-w-xs truncate rounded-md bg-mk-surface px-3 py-1 text-center text-xs text-mk-dim ring-1 ring-mk-line">
                  yourstore.com
                </span>
              </div>
              <div className="[container-type:inline-size]">
                <TemplateThumb
                  template={template}
                  tiles={Math.min(s.gridColumns, 4)}
                  scale="2.6cqw"
                  priority
                  className="aspect-[16/10]"
                />
              </div>
            </div>
            <div className="absolute -bottom-8 right-0 hidden w-52 rounded-[2.2rem] mk-dark bg-navy-950 p-2 shadow-[0_40px_80px_-30px_rgb(15_23_42/0.7)] ring-1 ring-mk-line md:block lg:w-60">
              <div className="overflow-hidden rounded-xl">
                <TemplateThumb
                  template={template}
                  phone
                  priority
                  scale={7.5}
                  className="aspect-[9/18]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="design" className="bg-mk-surface py-20 sm:py-28">
        <div className={`${container} grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20`}>
          <div>
            <SectionHeading
              id="design"
              eyebrow="Design choices"
              title="What this template sets"
              intro="Every choice below can be changed after you apply the template — in your admin under Settings → Theme → Customize."
            />
            <h3 className="mt-10 text-xs font-semibold tracking-[0.14em] text-mk-dim uppercase">
              Colors
            </h3>
            <ul className="mt-4 grid grid-cols-5 gap-2 sm:gap-3">
              {swatches.map(([label, hex]) => (
                <li key={label} className="min-w-0">
                  <span
                    className="block aspect-[4/5] rounded-xl ring-1 ring-mk-line"
                    style={{ background: hex }}
                  />
                  <span className="mt-2 block truncate text-xs font-medium text-mk-fg-soft">
                    {label}
                  </span>
                  <span className="block font-mono text-[10px] text-mk-dim uppercase">{hex}</span>
                </li>
              ))}
            </ul>
          </div>
          <dl className="divide-y divide-mk-line self-start rounded-2xl bg-mk-subtle px-1 ring-1 ring-mk-line">
            {tokens.map(([k, v]) => (
              <div
                key={k}
                className="grid grid-cols-[8rem_1fr] gap-4 px-5 py-4 text-sm sm:grid-cols-[11rem_1fr]"
              >
                <dt className="text-mk-dim">{k}</dt>
                <dd className="font-medium text-mk-fg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className={paper}>
        <Row
          template={template}
          id="more-industry"
          title={`More for ${template.industryLabel.toLowerCase()}`}
          items={sameIndustry}
        />
      </div>
      <CtaBand
        title={`Start your store with ${template.name}`}
        body="Pick it when you sign up, then make it yours. You can switch templates any time."
        template={template.id}
        photo="boutique-interior"
      />
    </>
  );
}
