import Link from 'next/link';
import { BRAND } from '@repo/contracts';
import { jsonLd, siteUrl } from '@/lib/seo';
import {
  findGlossaryTerm,
  GLOSSARY,
  GLOSSARY_CATEGORIES,
  type GlossaryTerm,
  termQuestion,
} from './glossary-data';
import {
  Arrow,
  Breadcrumbs,
  container,
  CtaBand,
  display,
  Eyebrow,
  focusRing,
  lead,
  paper,
  textLink,
} from './page-parts';

const categoryId = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');

/** The whole glossary as one schema.org DefinedTermSet. */
function termSet() {
  const url = `${siteUrl()}/glossary`;
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    '@id': `${url}#terms`,
    name: `${BRAND.name} ecommerce glossary`,
    url,
    inLanguage: 'en-IN',
    publisher: { '@id': `${siteUrl()}/#organization` },
    hasDefinedTerm: GLOSSARY.map((t) => ({
      '@type': 'DefinedTerm',
      '@id': `${siteUrl()}/glossary/${t.slug}#term`,
      name: t.term,
      url: `${siteUrl()}/glossary/${t.slug}`,
    })),
  };
}

function termSchema(t: GlossaryTerm) {
  const url = `${siteUrl()}/glossary/${t.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTerm',
      '@id': `${url}#term`,
      name: t.term,
      ...(t.aka?.length ? { alternateName: t.aka } : {}),
      description: t.definition,
      url,
      inDefinedTermSet: { '@id': `${siteUrl()}/glossary#terms` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: termQuestion(t),
          acceptedAnswer: { '@type': 'Answer', text: t.definition },
        },
        ...(t.faqs ?? []).map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      ],
    },
  ];
}

/** `/glossary`: every term, grouped, with its one-line definition. */
export function GlossaryHub() {
  const letters = [...new Set(GLOSSARY.map((t) => t.term[0]!.toUpperCase()))].sort();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(termSet()) }} />
      <section className={`relative isolate overflow-hidden ${paper}`}>
        <div className={`${container} pt-10 pb-14 sm:pt-14 sm:pb-16`}>
          <Breadcrumbs items={[{ label: 'Glossary' }]} />
          <div className="mt-8 max-w-3xl">
            <Eyebrow>Ecommerce glossary</Eyebrow>
            <h1 className={`mt-5 text-mk-fg ${display}`}>Ecommerce terms, explained simply</h1>
            <p className={`mt-6 text-mk-muted ${lead}`}>
              {GLOSSARY.length} words you meet when you sell online in India, from UPI and RTO to
              GSTIN and chargebacks. Each starts with a plain one-line answer, then what it means
              for your store.
            </p>
          </div>
          <p className="mt-8 text-sm text-mk-muted">
            {letters.length} letters · {GLOSSARY_CATEGORIES.length} topics:{' '}
            {GLOSSARY_CATEGORIES.map((c, i) => (
              <span key={c}>
                {i ? ' · ' : ''}
                <a href={`#${categoryId(c)}`} className={`${textLink} ${focusRing}`}>
                  {c}
                </a>
              </span>
            ))}
          </p>
        </div>
      </section>
      {GLOSSARY_CATEGORIES.map((category, i) => {
        const terms = GLOSSARY.filter((t) => t.category === category);
        return (
          <section
            key={category}
            id={categoryId(category)}
            aria-labelledby={`gl-${i}`}
            className="scroll-mt-20 bg-mk-surface pt-14 sm:pt-16"
          >
            <div className={container}>
              <h2
                id={`gl-${i}`}
                className="border-t border-mk-line pt-10 text-2xl font-semibold tracking-tight text-mk-fg"
              >
                {category}
              </h2>
              <dl className="mt-6 grid gap-4 md:grid-cols-2">
                {terms.map((t) => (
                  <div
                    key={t.slug}
                    className="rounded-xl bg-mk-subtle p-6 ring-1 ring-mk-line transition hover:bg-mk-surface-2"
                  >
                    <dt className="font-semibold text-mk-fg">
                      <a href={`/glossary/${t.slug}`} className={`hover:underline ${focusRing}`}>
                        {t.term}
                      </a>
                    </dt>
                    <dd className="mt-2 text-[0.9375rem] leading-7 text-mk-muted">
                      {t.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        );
      })}
      <div className="bg-mk-surface pb-20 sm:pb-24" />
      <CtaBand />
    </>
  );
}

/** `/glossary/<slug>`: one term. */
export function GlossaryTermPage({ term }: { term: GlossaryTerm }) {
  const related = term.related.map(findGlossaryTerm).filter((t) => !!t);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(termSchema(term)) }}
      />
      <section className={`relative isolate overflow-hidden ${paper}`}>
        <div className={`${container} pt-10 pb-12 sm:pt-14 sm:pb-14`}>
          <Breadcrumbs items={[{ label: 'Glossary', href: '/glossary' }, { label: term.term }]} />
          <div className="mt-8 max-w-3xl">
            <Eyebrow>{term.category}</Eyebrow>
            <h1 className={`mt-5 text-mk-fg ${display}`}>{termQuestion(term)}</h1>
            {term.aka?.length ? (
              <p className="mt-4 text-sm text-mk-dim">Also called: {term.aka.join(', ')}</p>
            ) : null}
          </div>
        </div>
      </section>
      <section className="bg-mk-surface py-14 sm:py-16">
        <article className={`${container} grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem]`}>
          <div className="max-w-3xl">
            <p className="rounded-xl bg-mk-subtle p-6 text-lg leading-8 text-mk-fg ring-1 ring-mk-line">
              <strong className="font-semibold">{term.term}:</strong> {term.definition}
            </p>
            {term.body.map((p) => (
              <p key={p.slice(0, 40)} className="mt-6 text-[1.0625rem] leading-8 text-mk-fg-soft">
                {p}
              </p>
            ))}
            {term.faqs?.length ? (
              <>
                <h2 className="mt-10 text-xl font-semibold tracking-tight text-mk-fg">Questions</h2>
                <div className="mt-4 space-y-6">
                  {term.faqs.map((f) => (
                    <div key={f.q}>
                      <h3 className="text-lg font-semibold text-mk-fg">{f.q}</h3>
                      <p className="mt-2 text-[1.0625rem] leading-8 text-mk-fg-soft">{f.a}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {term.inProduct ? (
              <>
                <h2 className="mt-10 text-xl font-semibold tracking-tight text-mk-fg">
                  In {BRAND.name}
                </h2>
                <p className="mt-3 text-[1.0625rem] leading-8 text-mk-fg-soft">{term.inProduct}</p>
              </>
            ) : null}
            {term.links.length ? (
              <>
                <h2 className="mt-10 text-xl font-semibold tracking-tight text-mk-fg">
                  Learn more
                </h2>
                <ul className="mt-3 space-y-2">
                  {term.links.map((l) => (
                    <li key={l.href}>
                      <a href={l.href} className={`${textLink} ${focusRing}`}>
                        {l.label} <Arrow />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <aside className="self-start rounded-xl bg-mk-subtle p-6 ring-1 ring-mk-line lg:sticky lg:top-24">
            <h2 className="text-[11px] font-semibold tracking-[0.14em] text-mk-dim uppercase">
              Related terms
            </h2>
            <ul className="mt-3 space-y-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <a
                    href={`/glossary/${r.slug}`}
                    className={`font-medium text-mk-fg hover:underline ${focusRing}`}
                  >
                    {r.term}
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/glossary" className={`mt-6 inline-block text-sm ${textLink} ${focusRing}`}>
              All {GLOSSARY.length} terms <Arrow />
            </Link>
          </aside>
        </article>
      </section>
      <CtaBand />
    </>
  );
}
