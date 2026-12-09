import { THEME_INDUSTRIES, THEME_TEMPLATES } from '@repo/contracts';
import { breadcrumbs, faqPage, jsonLd, siteUrl } from '@/lib/seo';
import {
  Arrow,
  Breadcrumbs,
  buttonPrimary,
  buttonSecondary,
  container,
  CtaBand,
  display,
  lead,
  paper,
  SectionHeading,
  textLink,
} from './page-parts';
import { inr, TemplateCard } from './template-card';
import { TEMPLATE_INDUSTRY_COPY, type TemplateIndustryCopy } from './template-industries';
import { demoStoreUrl, signupUrl } from './urls';

/** How many designs the hub shows before "See all". */
const SHOWN = 12;

/** `/templates/<industry>`: the indexable page for one industry's designs. */
export function TemplateIndustryPage({ copy }: { copy: TemplateIndustryCopy }) {
  const path = `/templates/${copy.id}`;
  const all = THEME_TEMPLATES.filter((t) => t.industry === copy.id);
  const shown = all.slice(0, SHOWN);
  const free = all.filter((t) => !t.premium);
  const prices = all.flatMap((t) => (t.premium ? [t.premium.price] : []));
  const from = prices.length ? Math.min(...prices) : null;
  const label = THEME_INDUSTRIES.find((i) => i.id === copy.id)?.label ?? copy.heading;
  const browseAll = `/templates?industry=${copy.id}#catalog`;

  const list = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${siteUrl()}${path}#page`,
    url: `${siteUrl()}${path}`,
    name: copy.heading,
    description: copy.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${siteUrl()}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: all.length,
      itemListElement: shown.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `${t.name} (${t.styleLabel})`,
        url: `${siteUrl()}/templates/${t.id}`,
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(list) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqPage(copy.faqs, path)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbs(
              [
                { name: 'Templates', path: '/templates' },
                { name: label, path },
              ],
              path,
            ),
          ),
        }}
      />

      <section className="bg-mk-bg">
        <div className={`${container} pt-10 pb-14 sm:pt-14 sm:pb-16`}>
          <Breadcrumbs items={[{ label: 'Templates', href: '/templates' }, { label }]} />
          <h1 className={`${display} mt-6 max-w-4xl text-mk-fg`}>{copy.heading}</h1>
          <p className={`${lead} mt-6 max-w-3xl text-mk-muted`}>{copy.intro}</p>
          <p className="mt-4 text-sm text-mk-dim">
            {all.length} designs · {free.length} free
            {from ? ` · others from ${inr(from)} one-time` : ''} · all mobile-ready
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {free[0] ? (
              <a href={`${signupUrl}?template=${free[0].id}`} className={buttonPrimary}>
                Start free with {free[0].name}
              </a>
            ) : null}
            <a href={browseAll} className={buttonSecondary}>
              Browse all {all.length} designs
            </a>
          </div>
        </div>
      </section>

      <section aria-labelledby="designs" className="pb-16 sm:pb-20">
        <div className={container}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              id="designs"
              title={`Popular ${label.toLowerCase()} designs`}
              size="md"
            />
            <a
              href={browseAll}
              className={`group inline-flex items-center gap-1 text-sm ${textLink}`}
            >
              See all {all.length} <Arrow />
            </a>
          </div>
          <ul className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((t) => (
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

      <section aria-labelledby="needs" className={`${paper} py-16 sm:py-20`}>
        <div className={container}>
          <SectionHeading
            id="needs"
            title={`What your ${label.toLowerCase()} store gets`}
            size="md"
          />
          <p className="mt-3 max-w-2xl text-mk-muted">
            Every design includes these. Change colours, fonts and sections without code.
          </p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {copy.needs.map((n) => (
              <li key={n.title} className="rounded-2xl bg-mk-bg p-6 ring-1 ring-mk-line">
                <h3 className="text-lg font-semibold text-mk-fg">{n.title}</h3>
                <p className="mt-2 text-mk-muted">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq" className="py-16 sm:py-20">
        <div className={`${container} grid gap-12 lg:grid-cols-[1fr_20rem]`}>
          <div>
            <SectionHeading id="faq" title="Questions sellers ask" size="md" />
            <div className="mt-8 divide-y divide-mk-line border-y border-mk-line">
              {copy.faqs.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-lg font-medium text-mk-fg [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="mt-0.5 text-2xl leading-none text-mk-dim transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-mk-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <aside className="space-y-8">
            {copy.guide ? (
              <div>
                <p className="text-xs font-semibold tracking-wider text-mk-dim uppercase">
                  Read the guide
                </p>
                <a href={`/blog/${copy.guide.slug}`} className={`mt-2 inline-block ${textLink}`}>
                  {copy.guide.label} →
                </a>
              </div>
            ) : null}
            <div>
              <p className="text-xs font-semibold tracking-wider text-mk-dim uppercase">
                Templates for other stores
              </p>
              <ul className="mt-3 space-y-2">
                {TEMPLATE_INDUSTRY_COPY.filter((c) => c.id !== copy.id).map((c) => (
                  <li key={c.id}>
                    <a href={`/templates/${c.id}`} className="text-mk-muted hover:text-mk-fg">
                      {THEME_INDUSTRIES.find((i) => i.id === c.id)?.label ?? c.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
