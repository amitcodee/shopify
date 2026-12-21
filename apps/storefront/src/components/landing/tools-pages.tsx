import Link from 'next/link';
import { BRAND } from '@repo/contracts';
import { jsonLd, siteUrl } from '@/lib/seo';
import { fetchPlanTerms, termsSentence } from './public-api';
import { signupUrl } from './urls';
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
import { ToolCalculator } from './tools-calculators';
import { type Tool, TOOLS } from './tools-data';

function toolSchema(t: Tool) {
  const url = `${siteUrl()}/tools/${t.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: t.heading,
      url,
      description: t.description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (runs in the browser)',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      inLanguage: 'en-IN',
      publisher: { '@id': `${siteUrl()}/#organization` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: t.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: `How to use the ${t.name}`,
      step: t.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
    },
  ];
}

/** `/tools`: the free calculators and policy generators. */
export function ToolsHub() {
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Free tools for online sellers by ${BRAND.name}`,
    itemListElement: TOOLS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${siteUrl()}/tools/${t.slug}`,
      name: t.heading,
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(list) }} />
      <section className={`relative isolate overflow-hidden ${paper}`}>
        <div className={`${container} pt-10 pb-14 sm:pt-14 sm:pb-16`}>
          <Breadcrumbs items={[{ label: 'Free tools' }]} />
          <div className="mt-8 max-w-3xl">
            <Eyebrow>Free tools</Eyebrow>
            <h1 className={`mt-5 text-mk-fg ${display}`}>Free tools for online sellers</h1>
            <p className={`mt-6 text-mk-muted ${lead}`}>
              GST, profit margin, marketplace fee, courier weight and discount calculators, a GST
              invoice maker, a shipping label maker, a UPI QR code generator, and return, shipping
              and privacy policy generators. Free, no sign-up, and nothing you type is sent
              anywhere.
            </p>
          </div>
        </div>
      </section>
      <section className="bg-mk-surface py-14 sm:py-16">
        <ul className={`${container} grid gap-4 md:grid-cols-2`}>
          {TOOLS.map((t) => (
            <li key={t.slug}>
              <a
                href={`/tools/${t.slug}`}
                className={`block h-full rounded-xl bg-mk-subtle p-6 ring-1 ring-mk-line transition hover:bg-mk-surface-2 ${focusRing}`}
              >
                <h2 className="text-lg font-semibold text-mk-fg">{t.heading}</h2>
                <p className="mt-2 text-[0.9375rem] leading-7 text-mk-muted">{t.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-mk-accent">
                  Open the {t.name.toLowerCase()} <Arrow />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}

/** `/tools/<slug>`: one calculator with how it works. */
export async function ToolPage({ tool }: { tool: Tool }) {
  const planTerms = await fetchPlanTerms();
  const terms = termsSentence(planTerms);
  const others = TOOLS.filter((t) => t.slug !== tool.slug);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(toolSchema(tool)) }}
      />
      <section className={`relative isolate overflow-hidden ${paper}`}>
        <div className={`${container} pt-10 pb-10 sm:pt-14 sm:pb-12`}>
          <Breadcrumbs items={[{ label: 'Free tools', href: '/tools' }, { label: tool.name }]} />
          <div className="mt-8 max-w-3xl">
            <Eyebrow>Free tool</Eyebrow>
            <h1 className={`mt-5 text-mk-fg ${display}`}>{tool.heading}</h1>
            <p className="mt-6 text-lg leading-8 text-mk-fg-soft">{tool.answer}</p>
          </div>
        </div>
      </section>
      <section className="bg-mk-surface py-10 sm:py-12">
        <div className={container}>
          <div className="rounded-2xl bg-mk-surface p-5 ring-1 ring-mk-line sm:p-8">
            <ToolCalculator slug={tool.slug} />
          </div>
          <aside
            aria-label={`About ${BRAND.name}`}
            className="mt-6 flex flex-col gap-4 rounded-2xl bg-mk-subtle p-5 ring-1 ring-mk-line sm:flex-row sm:items-center sm:justify-between sm:p-6"
          >
            <div className="max-w-2xl">
              <p className="text-[1.0625rem] leading-7 font-medium text-mk-fg">{tool.cta}</p>
              <p className="mt-1 text-sm text-mk-muted">{terms}</p>
            </div>
            <a
              href={signupUrl}
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-mk-action px-5 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover ${focusRing}`}
            >
              {planTerms && planTerms.trialDays > 0 ? 'Start your free trial' : 'Create your store'}{' '}
              <Arrow />
            </a>
          </aside>
        </div>
      </section>
      <section className="bg-mk-surface pb-14 sm:pb-16">
        <article className={`${container} grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem]`}>
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold tracking-tight text-mk-fg">
              {tool.sections?.method ?? 'How it is worked out'}
            </h2>
            <dl className="mt-4 space-y-3">
              {tool.formula.map((f) => (
                <div key={f.label} className="rounded-xl bg-mk-subtle p-4 ring-1 ring-mk-line">
                  <dt className="text-sm font-semibold text-mk-fg">{f.label}</dt>
                  <dd
                    className={`mt-1 text-sm leading-6 text-mk-fg-soft ${tool.sections ? '' : 'font-mono'}`}
                  >
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-10 text-2xl font-semibold tracking-tight text-mk-fg">
              {tool.sections?.example ?? 'Example'}
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-8 text-mk-fg-soft">{tool.example}</p>
            <h2 className="mt-10 text-2xl font-semibold tracking-tight text-mk-fg">
              How to use it
            </h2>
            <ol className="mt-3 list-decimal space-y-2 pl-6 text-[1.0625rem] leading-8 text-mk-fg-soft">
              {tool.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <h2 className="mt-10 text-2xl font-semibold tracking-tight text-mk-fg">Questions</h2>
            <div className="mt-4 space-y-6">
              {tool.faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="text-lg font-semibold text-mk-fg">{f.q}</h3>
                  <p className="mt-2 text-[1.0625rem] leading-8 text-mk-fg-soft">{f.a}</p>
                </div>
              ))}
            </div>
            <h2 className="mt-10 text-2xl font-semibold tracking-tight text-mk-fg">Learn more</h2>
            <ul className="mt-3 space-y-2">
              {tool.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className={`${textLink} ${focusRing}`}>
                    {l.label} <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <aside className="self-start rounded-xl bg-mk-subtle p-6 ring-1 ring-mk-line lg:sticky lg:top-24">
            <h2 className="text-[11px] font-semibold tracking-[0.14em] text-mk-dim uppercase">
              More free tools
            </h2>
            <ul className="mt-3 space-y-3">
              {others.map((t) => (
                <li key={t.slug}>
                  <a
                    href={`/tools/${t.slug}`}
                    className={`font-medium text-mk-fg hover:underline ${focusRing}`}
                  >
                    {t.name}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-6 text-mk-muted">
              {tool.sections
                ? `Selling online? ${BRAND.name} has starter policy pages built in and shows which legal pages your store is still missing.`
                : `Selling online? ${BRAND.name} works out GST on every order and prints GST invoices for you.`}
            </p>
            <Link
              href={tool.sections ? '/features/online-store' : '/features/gst-invoicing'}
              className={`mt-2 inline-block text-sm ${textLink}`}
            >
              {tool.sections ? 'Online store features' : 'GST invoicing'} <Arrow />
            </Link>
          </aside>
        </article>
      </section>
      <CtaBand />
    </>
  );
}
