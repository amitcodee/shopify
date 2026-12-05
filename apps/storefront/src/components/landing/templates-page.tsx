import {
  FREE_TEMPLATE_COUNT,
  PREMIUM_FROM_PRICE,
  PREMIUM_TEMPLATE_COUNT,
  THEME_INDUSTRIES,
  THEME_TEMPLATES,
} from '@repo/contracts';
import {
  buttonGhostDark,
  buttonLight,
  container,
  CtaBand,
  display,
  Eyebrow,
  lead,
  paper,
  section,
  SectionHeading,
} from './page-parts';
import { inr } from './template-card';
import { TemplateGallery } from './template-gallery';
import { demoStoreUrl, signupUrl } from './urls';

const STATS = [
  [String(THEME_TEMPLATES.length), 'templates'],
  [String(THEME_INDUSTRIES.length), 'industries'],
  [String(FREE_TEMPLATE_COUNT), 'free'],
  [String(PREMIUM_TEMPLATE_COUNT), `paid, from ${inr(PREMIUM_FROM_PRICE)}`],
] as const;

const INCLUDED = [
  ['Every page styled', 'Home, collections, product pages, cart and checkout follow the design.'],
  ['Made for phones', 'Each template has a phone layout, not just a shrunken desktop.'],
  ['Yours to change', 'Edit colors, fonts, sections and wording in the visual editor, with no code.'],
  ['Switch any time', 'Change templates later. Your products, orders and wording stay put.'],
];

/** The public template store; `industry` and `price` preselect filters. */
export function TemplatesPage({ industry, price }: { industry: string; price: string }) {
  return (
    <>
      <section className="bg-mk-bg">
        <div className={`${container} py-16 sm:py-20`}>
          <div className="max-w-3xl">
            <Eyebrow>Templates</Eyebrow>
            <h1 className={`mt-5 text-mk-fg ${display}`}>
              {THEME_TEMPLATES.length} store designs. No two alike.
            </h1>
            <p className={`mt-6 max-w-2xl text-mk-muted ${lead}`}>
              Each industry gets its own hand-picked layouts, colors and fonts, and no design repeats
              inside an industry. Preview any template live on our demo store, start with the one you
              like, then change anything you want.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#catalog" className={buttonLight}>
                Browse templates
              </a>
              <a
                href={`${demoStoreUrl}/`}
                target="_blank"
                rel="noreferrer"
                className={buttonGhostDark}
              >
                Open the demo store<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
          <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-mk-line ring-1 ring-mk-line sm:grid-cols-4">
            {STATS.map(([value, label]) => (
              <div key={label} className="bg-mk-bg px-6 py-5">
                <dt className="sr-only">{label}</dt>
                <dd>
                  <span className="block text-2xl font-semibold tracking-tight text-mk-fg tabular-nums">
                    {value}
                  </span>
                  <span className="mt-1 block text-sm text-mk-muted">{label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div id="catalog" className="scroll-mt-16">
        <TemplateGallery
          initialIndustry={THEME_INDUSTRIES.some((i) => i.id === industry) ? industry : ''}
          initialPrice={price === 'free' || price === 'paid' ? price : ''}
          demoStoreUrl={demoStoreUrl}
          signupUrl={signupUrl}
        />
      </div>

      <section aria-labelledby="included" className={`${paper} ${section}`}>
        <div className={container}>
          <SectionHeading id="included" eyebrow="In every template" title="More than a homepage" />
          <dl className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-mk-line ring-1 ring-mk-line sm:grid-cols-2 lg:grid-cols-4">
            {INCLUDED.map(([term, text]) => (
              <div key={term} className="bg-mk-surface p-7">
                <dt className="text-base font-semibold text-mk-fg">{term}</dt>
                <dd className="mt-2 text-[0.9375rem] leading-7 text-mk-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
