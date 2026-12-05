/* eslint-disable @next/next/no-html-link-for-pages -- the root layout picks the marketing page from the request path, so links between marketing pages must be full page loads, not client navigations. */
/* eslint-disable @next/next/no-img-element -- static same-origin photos with explicit sizes. */
import {
  findThemeTemplate,
  SUPPORTED_CURRENCIES,
  FREE_TEMPLATE_COUNT,
  PREMIUM_STYLES,
  THEME_INDUSTRIES,
  THEME_STYLES,
  THEME_TEMPLATES,
  type ThemeTemplate,
} from '@repo/contracts';
import type { ReactNode } from 'react';
import { FeatureMock } from './mocks';
import { fetchPlanTerms, type PlanTerms, termsSentence } from './public-api';
import { Arrow, buttonPrimary, buttonSecondary, displayFace } from './page-parts';
import { Photo, productPhoto } from './photos';
import { CommerceShowcase } from './commerce-showcase';
import { StoreTabs } from './store-tabs';
import { TemplateThumb } from '@repo/template-preview';
import { apiDocsUrl, signupUrl } from './urls';
import { AnswerSection, IndiaOverview } from './india-content';

/**
 * The platform home page: a split hero with a shoppable template preview, then rounded dark "stages" that slide over one
 * another. Every number comes from the catalog or contracts, and every feature named here exists.
 */

const wrap = 'mx-auto w-full max-w-[90rem] px-5 sm:px-8 lg:px-[5.5rem]';
const focusWhite =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg';
const h2 = `${displayFace} text-[2.5rem] leading-[1.06] font-normal tracking-[-0.03em] text-balance sm:text-[3.25rem] lg:text-[4rem]`;
const h3 = `${displayFace} text-[2rem] leading-[1.1] font-normal tracking-[-0.025em] text-balance sm:text-[2.5rem] lg:text-5xl`;
const inlineLink = `rounded underline underline-offset-2 hover:text-mk-fg ${focusWhite}`;

/** A full-width chapter of the platform overview. */
function Stage({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className: string;
  label?: string;
}) {
  return (
    <section
      aria-label={label}
      className={`relative overflow-hidden border-b border-mk-line pb-16 sm:pb-24 ${className}`}
    >
      {children}
    </section>
  );
}

/** Dark card holding a product mock that bleeds off its lower edge. */
function MockPanel({
  kind,
  className = '',
}: {
  kind: Parameters<typeof FeatureMock>[0]['kind'];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-80 overflow-hidden rounded-2xl bg-mk-surface px-5 pt-6 ring-1 ring-mk-line sm:px-7 sm:pt-8 ${className}`}
    >
      <div className="pointer-events-none origin-top select-none">
        <FeatureMock kind={kind} />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-mk-bg/60 to-transparent" />
    </div>
  );
}

// ── Hero ────────────────────────────────────────────────────────────────────────

function Hero({ terms }: { terms: PlanTerms | null }) {
  const featured = findThemeTemplate('fashion-panorama');
  const trust = [
    terms && terms.trialDays > 0 ? `${terms.trialDays}-day free trial` : null,
    terms && terms.trialDays > 0 ? 'No card needed' : null,
    terms?.noSalesFee ? 'No fee on your sales' : null,
  ].filter((t): t is string => t !== null);
  return (
    <section className="market-cover border-b border-mk-line text-mk-fg">
      <div
        className={`${wrap} grid items-center gap-8 pt-10 pb-8 sm:pt-12 sm:pb-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:py-14`}
      >
        <div className="min-w-0">
          <p className="mb-5 flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">
            <span aria-hidden="true" className="h-0.5 w-8 bg-current" />
            Make E Shop · Ecommerce for India
          </p>
          <h1
            className={`${displayFace} text-[clamp(3.15rem,5.9vw,5.8rem)] leading-[0.96] font-medium tracking-[-0.065em]`}
          >
            Build your <em className="market-editorial block">online store</em> in India
          </h1>
          <p className="mt-6 max-w-[29rem] text-lg leading-relaxed text-mk-muted sm:text-xl">
            Create your store with Make E Shop. Accept UPI through supported gateways, offer cash on
            delivery, and manage products, orders and GST invoicing from one workspace.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={signupUrl} className={`group ${buttonPrimary}`}>
              Start free trial <Arrow />
            </a>
            <a
              href="/templates"
              className={`inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-mk-fg underline decoration-mk-fg/40 underline-offset-4 hover:decoration-current ${focusWhite}`}
            >
              Browse templates <span aria-hidden="true">↗</span>
            </a>
          </div>
          {trust.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mk-muted">
              {trust.map((item) => (
                <li key={item}>
                  <span aria-hidden="true" className="mr-1.5 text-mk-accent">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
        <CommerceShowcase
          template={featured ? { id: featured.id, name: featured.name } : undefined}
        />
      </div>
      <div className="border-t border-mk-line bg-mk-bg/70">
        <dl className={`${wrap} grid grid-cols-3 divide-x divide-mk-line py-5 sm:py-6`}>
          {[
            [FREE_TEMPLATE_COUNT, 'Free templates'],
            [THEME_INDUSTRIES.length, 'Industries'],
            [SUPPORTED_CURRENCIES.length, 'Display currencies'],
          ].map(([value, label]) => (
            <div
              key={label}
              className="flex min-w-0 flex-col gap-1 px-3 first:pl-0 last:pr-0 sm:flex-row sm:items-baseline sm:gap-4 sm:px-8"
            >
              <dt className="order-2 text-xs font-medium text-mk-muted sm:text-base">{label}</dt>
              <dd
                className={`${displayFace} text-3xl leading-none font-medium tracking-tighter text-mk-fg tabular-nums sm:text-5xl`}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
// ── Template tabs ───────────────────────────────────────────────────────────────

function TemplateTile({ template }: { template: ThemeTemplate }) {
  return (
    <a
      href={`/templates/${template.id}`}
      className={`group block overflow-hidden rounded-xl border border-mk-line bg-mk-elevated transition-shadow hover:shadow-lg ${focusWhite}`}
    >
      <div className="aspect-[1.32] overflow-hidden border-b border-mk-line [container-type:inline-size]">
        <TemplateThumb template={template} tiles={3} scale="2.65cqw" />
      </div>
      <span className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
        <span>
          <span className="block text-xs font-medium text-mk-dim">
            {template.industryLabel} · {template.styleLabel}
          </span>
          <span className="mt-1 block text-xl font-semibold tracking-tight text-mk-fg">
            {template.name}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full border border-mk-line text-mk-fg transition-colors group-hover:bg-mk-action group-hover:text-mk-on-action"
        >
          ↗
        </span>
      </span>
    </a>
  );
}

const TAB_ROWS: { id: string; label: string; styles: [string, string, string] }[] = [
  { id: 'fashion', label: 'Fashion', styles: ['slideshow', 'float', 'luxe'] },
  { id: 'beauty', label: 'Beauty', styles: ['glow', 'arch', 'circles'] },
  { id: 'food', label: 'Food', styles: ['board', 'market', 'poster'] },
  { id: 'home', label: 'Home', styles: ['bento', 'promo', 'showroom'] },
];

function StoreStage() {
  const tabs = TAB_ROWS.map((row) => ({
    id: row.id,
    label: row.label,
    panel: (
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {row.styles.map((style) => {
          const template = findThemeTemplate(`${row.id}-${style}`);
          return template ? (
            <li key={style}>
              <TemplateTile template={template} />
            </li>
          ) : null;
        })}
      </ul>
    ),
  }));
  return (
    <Stage label="Templates" className="bg-mk-bg pt-14 text-mk-fg sm:pt-20">
      <div className={wrap}>
        <StoreTabs tabs={tabs} />
        <p className="mt-10 text-lg text-mk-muted">
          {THEME_STYLES.length - PREMIUM_STYLES.length} free design styles and{' '}
          {PREMIUM_STYLES.length} premium ones, across {THEME_INDUSTRIES.length} industries.{' '}
          <a href="/templates" className={inlineLink}>
            See all {THEME_TEMPLATES.length} templates
          </a>
          .
        </p>

        {/* Moving house */}
        <div className="mk-dark relative mt-20 grid grid-cols-1 overflow-hidden text-mk-fg rounded-3xl bg-[linear-gradient(120deg,#0a2f2a,#07191c_60%)] ring-1 ring-mk-line sm:mt-28 lg:grid-cols-2">
          <div className="px-7 py-12 sm:px-12 sm:py-16">
            <h2 data-reveal className={h3}>
              Already selling somewhere else? Bring your catalog with you.
            </h2>
            <p className="mt-5 max-w-md text-lg leading-[1.5] text-mk-muted">
              Import your products from a CSV with one row per variant, then follow the{' '}
              <a href="/switch" className={inlineLink}>
                launch checklist
              </a>
              .
            </p>
          </div>
          <div className="relative min-h-72 lg:min-h-0">
            <Photo
              name="shipping-boxes"
              alt=""
              className="absolute inset-0 opacity-80"
              position="center 40%"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#08201f] to-transparent to-50%"
            />
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ── One admin ───────────────────────────────────────────────────────────────────

function FeatureColumn({
  title,
  href,
  linkText,
  children,
  kind,
}: {
  title: string;
  href: string;
  linkText: string;
  children: ReactNode;
  kind: Parameters<typeof FeatureMock>[0]['kind'];
}) {
  return (
    <div>
      <MockPanel kind={kind} />
      <h3 className={`mt-6 text-xl font-medium ${displayFace}`}>{title}</h3>
      <p className="mt-2 leading-6 text-mk-dim">
        <a href={href} className={inlineLink}>
          {linkText}
        </a>{' '}
        {children}
      </p>
    </div>
  );
}

function RunStage() {
  return (
    <section className="bg-mk-bg pb-24 text-mk-fg sm:pb-32">
      <div className={wrap}>
        <h2 data-reveal className={`max-w-3xl ${h2}`}>
          Everything runs from one admin.
        </h2>
        <div data-reveal="stagger" className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-5">
          <FeatureColumn
            kind="storefront"
            title="A store that is ready to sell"
            href="/features/online-store"
            linkText="Pages, blog and menus"
          >
            come with every template, and you can switch design any time.
          </FeatureColumn>
          <FeatureColumn
            kind="orders"
            title="Orders, stock and returns"
            href="/features/orders"
            linkText="Fulfil orders"
          >
            and print packing slips, then approve returns next to live stock counts.
          </FeatureColumn>
          <FeatureColumn
            kind="payments"
            title="Paid your way"
            href="/features/payments"
            linkText="Connect your gateway or COD"
          >
            and the money goes to your own account, with refunds handled in the admin.
          </FeatureColumn>
        </div>

        <h2 data-reveal className={`mt-24 max-w-3xl sm:mt-32 ${h2}`}>
          Sell across borders.
        </h2>
        <div className="mk-dark mt-12 grid grid-cols-1 overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#124135,#061e20_70%)] ring-1 ring-mk-line lg:grid-cols-[1fr_1.2fr]">
          <div className="px-7 py-12 sm:px-12 sm:py-16">
            <p className="text-lg leading-[1.5] text-mk-muted">
              Show prices in up to {SUPPORTED_CURRENCIES.length} currencies, and take payment in
              them through Stripe or PayPal. Set{' '}
              <a href="/features/international" className={inlineLink}>
                shipping zones and taxes
              </a>{' '}
              by country, and sell from your own domain with automatic HTTPS.
            </p>
          </div>
          <div aria-hidden="true" className="px-5 pt-2 sm:px-10 lg:pt-12">
            <div className="pointer-events-none h-80 overflow-hidden select-none">
              <FeatureMock kind="currencies" />
            </div>
          </div>
        </div>

        <h2 data-reveal className={`mt-24 max-w-3xl sm:mt-32 ${h2}`}>
          From your first sale to a growing team.
        </h2>
        <ul data-reveal="stagger" className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-5">
          {(
            [
              [
                'market-stall',
                'Start small',
                'Pick a template, add a few products and share your link the same day.',
              ],
              [
                'packing-orders',
                'Grow with confidence',
                'Discounts, customer segments and abandoned-checkout emails bring shoppers back.',
              ],
              [
                'team-planning',
                'Bring in your team',
                'Give staff their own logins with exactly the permissions they need.',
              ],
            ] as const
          ).map(([photo, title, body]) => (
            <li key={title}>
              <div className="aspect-[4/3] overflow-hidden rounded-2xl">
                <Photo name={photo} alt="" />
              </div>
              <h3 className={`mt-6 text-xl font-medium ${displayFace}`}>{title}</h3>
              <p className="mt-2 leading-6 text-mk-dim">{body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex justify-center">
          <a href="/pricing" className={buttonSecondary}>
            Pick a plan that fits
          </a>
        </div>
      </div>
    </section>
  );
}

// ── AI, apps and developers ─────────────────────────────────────────────────────

const APPS = [
  'Free-shipping bar',
  'New arrival badges',
  'WhatsApp chat',
  'Share buttons',
  'Store cookie notice',
];

function BuildStage() {
  return (
    <Stage
      label="Design, apps and developers"
      className="mk-dark bg-[linear-gradient(180deg,#154c3e_0%,#10352e_22%,#08211e_60%,#061a19_100%)] pt-16 text-mk-fg sm:pt-24"
    >
      <div className={wrap}>
        <h2 data-reveal className={`max-w-3xl ${h2}`}>
          Restyle your store by describing it.
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="relative flex min-h-[24rem] items-center justify-center overflow-hidden rounded-3xl bg-[radial-gradient(40rem_24rem_at_70%_30%,rgb(54_160_108/0.34),transparent_70%),#0a2622] p-6 ring-1 ring-mk-line sm:p-12">
            <div
              aria-hidden="true"
              className="w-full max-w-lg rounded-2xl bg-mk-fg p-5 text-slate-900 shadow-2xl"
            >
              <p className="text-lg">Make it warmer, with a serif headline and a bolder hero</p>
              <div className="mt-6 flex items-center justify-between text-sm text-slate-500">
                <span>AI design assistant</span>
                <span className="flex size-9 items-center justify-center rounded-full bg-azure-600 text-mk-fg">
                  ↑
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col justify-end rounded-3xl bg-mk-surface p-7 ring-1 ring-mk-line sm:p-10">
            <h3 className={h3.replace('lg:text-5xl', 'lg:text-4xl')}>
              Preview first. Publish when you like it.
            </h3>
            <p className="mt-4 leading-[1.6] text-mk-muted">
              The theme editor autosaves to a private draft, so shoppers keep seeing your live store
              until you publish. The AI assistant is available when the platform has it switched on.
            </p>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-1 items-center gap-10 sm:mt-32 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 data-reveal className={h3}>
              Add features without touching code.
            </h2>
            <p className="mt-5 max-w-md text-lg leading-[1.5] text-mk-muted">
              Turn on built-in apps from your admin. They run on our platform, so no outside scripts
              are added to your store.
            </p>
          </div>
          <ul className="flex flex-wrap gap-3">
            {APPS.map((app) => (
              <li
                key={app}
                className="rounded-full bg-mk-surface-2 px-5 py-3 ring-1 ring-mk-line backdrop-blur"
              >
                {app}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-24 sm:mt-32">
          <h2 data-reveal className={`max-w-3xl ${h3}`}>
            Developers get a real API.
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-[1.5] text-mk-muted">
            Scoped{' '}
            <a href="/features/developers" className={inlineLink}>
              admin API tokens
            </a>
            , signed webhooks and an{' '}
            <a href={apiDocsUrl} target="_blank" rel="noreferrer" className={inlineLink}>
              OpenAPI reference
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{' '}
            let you connect your store to anything.
          </p>
          <div
            aria-hidden="true"
            className="mt-10 overflow-hidden rounded-2xl bg-[#061a19]/90 shadow-2xl ring-1 ring-mk-line"
          >
            <div className="flex items-center gap-2 border-b border-mk-line px-5 py-3.5 text-xs text-mk-dim">
              <span className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-rose-400" />
                <span className="size-2.5 rounded-full bg-amber-300" />
                <span className="size-2.5 rounded-full bg-leaf-400" />
              </span>
              <span className="ml-3 truncate">POST https://example.com/hooks</span>
            </div>
            <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-6 text-mk-muted">
              <code>
                <span className="text-mk-accent">x-commerce-topic</span>: orders/paid{'\n'}
                <span className="text-mk-accent">x-commerce-hmac-sha256</span>: 3q2+7w…{'\n\n'}
                {'{ '}
                <span className="text-mk-accent">&quot;number&quot;</span>
                {': '}
                <span className="text-amber-200">1042</span>
                {', '}
                <span className="text-mk-accent">&quot;total&quot;</span>
                {': '}
                <span className="text-amber-200">8318</span>
                {', '}
                <span className="text-mk-accent">&quot;currency&quot;</span>
                {': '}
                <span className="text-mk-leaf">&quot;USD&quot;</span>
                {' }'}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ── Checkout and trust ──────────────────────────────────────────────────────────

/** Product photos floating around the checkout. */
const FLOATERS = [
  ['fashion', 1, 'left-[2%] top-[6%] size-16 -rotate-6'],
  ['beauty', 2, 'right-[4%] top-[2%] size-20 rotate-6'],
  ['home', 3, 'left-[46%] top-[-2%] size-14 rotate-3'],
  ['jewelry', 1, 'right-[1%] bottom-[20%] size-16 -rotate-3'],
  ['food', 2, 'left-[38%] bottom-[2%] size-20 rotate-6'],
] as const;

function Globe() {
  const meridians = [18, 42, 66, 90];
  return (
    <svg viewBox="0 0 480 480" aria-hidden="true" className="w-full max-w-xl">
      <defs>
        <radialGradient id="cp-globe" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#1f7a6c" />
          <stop offset="55%" stopColor="#0b3532" />
          <stop offset="100%" stopColor="#03100f" />
        </radialGradient>
        <linearGradient id="cp-arc" x1="0" x2="1">
          <stop offset="0%" stopColor="#6ee0a0" stopOpacity="0" />
          <stop offset="100%" stopColor="#c8ffe0" />
        </linearGradient>
      </defs>
      <circle cx="240" cy="240" r="210" fill="url(#cp-globe)" />
      <g fill="none" stroke="rgb(200 255 224 / 0.14)">
        {meridians.map((rx) => (
          <ellipse key={rx} cx="240" cy="240" rx={rx * 2.3} ry="210" />
        ))}
        {[-140, -70, 0, 70, 140].map((dy) => (
          <ellipse
            key={dy}
            cx="240"
            cy={240 + dy}
            rx={Math.sqrt(210 * 210 - dy * dy)}
            ry={Math.sqrt(210 * 210 - dy * dy) * 0.16}
          />
        ))}
      </g>
      <g fill="none" stroke="url(#cp-arc)" strokeWidth="2" strokeLinecap="round">
        <path d="M130 200Q220 60 330 150" />
        <path d="M150 300Q250 180 360 260" />
        <path d="M210 360Q300 330 345 240" />
      </g>
      <g fill="#c8ffe0">
        {[
          [130, 200],
          [330, 150],
          [150, 300],
          [360, 260],
          [210, 360],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
        ))}
      </g>
    </svg>
  );
}

function TrustStage({ trialDays }: { trialDays: number | null }) {
  const facts: [string, string, string][] = [
    ['Currencies', String(SUPPORTED_CURRENCIES.length), 'to show prices in'],
    ...(trialDays
      ? [['Free trial', String(trialDays), 'days on every new store'] as [string, string, string]]
      : []),
    ['Card data', '0', 'card numbers ever reach our servers'],
  ];
  return (
    <Stage
      label="Checkout and security"
      className="mk-dark bg-[linear-gradient(180deg,#0c3a30_0%,#072019_40%,#04100e_100%)] pt-16 text-mk-fg sm:pt-24"
    >
      <div className={wrap}>
        <h2 data-reveal className={`mx-auto max-w-3xl text-center ${h2}`}>
          Built so the sale gets finished.
        </h2>
        <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:mt-20 lg:grid-cols-2">
          <div>
            <h3 className={h3}>A checkout that does the sums for you.</h3>
            <dl className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
              {facts.map(([label, value, note]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="mt-1 text-sm leading-5 text-mk-dim">
                    <span className="block font-semibold tracking-wide text-mk-leaf uppercase">
                      {label}
                    </span>
                    {note}
                  </dt>
                  <dd className={`text-6xl tracking-[-0.03em] ${displayFace}`}>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-10 max-w-lg leading-[1.6] text-mk-muted">
              Prices, discounts and taxes are worked out on the server, never trusted from the
              browser. Shoppers enter card details on Stripe or Razorpay&apos;s hosted page.
            </p>
          </div>
          <div className="relative py-10">
            {FLOATERS.map(([industry, n, position]) => (
              <img
                key={`${industry}-${n}`}
                src={productPhoto(industry, n)}
                width={600}
                height={600}
                alt=""
                loading="lazy"
                decoding="async"
                className={`absolute z-0 hidden rounded-xl object-cover shadow-xl lg:block ${position}`}
              />
            ))}
            <div
              aria-hidden="true"
              className="pointer-events-none relative z-10 mx-auto max-w-md select-none"
            >
              <FeatureMock kind="checkout" />
            </div>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-1 items-center gap-10 sm:mt-32 lg:grid-cols-2">
          <Globe />
          <div>
            <h2 data-reveal className={h3}>
              Every store is kept apart.
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-[1.5] text-mk-muted">
              Store data is separated in the database itself as well as in the application. Staff
              roles and two-factor sign-in protect your admin.{' '}
              <a href="/security" className={inlineLink}>
                How we protect stores
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ── Closing ─────────────────────────────────────────────────────────────────────

function ClosingStage({ terms }: { terms: PlanTerms | null }) {
  const steps = ['Pick a template', 'Add your products', 'Connect payments'];
  return (
    <Stage label="Get started" className="bg-mk-subtle pt-16 text-mk-fg sm:pt-24">
      <div className={wrap}>
        <h2 data-reveal className={`text-center ${h2}`}>
          Your store could be live today.
        </h2>
        <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="aspect-[3/4] overflow-hidden rounded-2xl">
              <Photo name="product-photography" alt="" />
            </div>
            <div className="mt-10 aspect-[3/4] overflow-hidden rounded-2xl">
              <Photo name="boutique-interior" alt="" />
            </div>
          </div>
          <div>
            <ol>
              {steps.map((step, i) => (
                <li
                  key={step}
                  className={`flex items-baseline gap-6 border-b border-mk-line py-6 text-[1.75rem] tracking-[-0.02em] sm:text-4xl ${displayFace}`}
                >
                  <span className="font-mono text-sm text-mk-leaf">0{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <a href={signupUrl} className={`mt-10 ${buttonPrimary}`}>
              Start free trial
            </a>
            <p className="mt-4 text-sm text-mk-dim">{termsSentence(terms)}</p>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/** The whole home page. */
export async function CinematicHome() {
  const terms = await fetchPlanTerms();
  return (
    <div className="bg-mk-bg">
      <Hero terms={terms} />
      <IndiaOverview />
      <StoreStage />
      <RunStage />
      <BuildStage />
      <TrustStage trialDays={terms?.trialDays ?? null} />
      <ClosingStage terms={terms} />
      <AnswerSection path="/" />
    </div>
  );
}
