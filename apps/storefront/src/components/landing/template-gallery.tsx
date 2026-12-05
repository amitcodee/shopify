'use client';

/* eslint-disable @next/next/no-img-element -- static same-origin photos with explicit sizes; next/image adds nothing here. */
import { TEMPLATE_LOOKS, THEME_INDUSTRIES, THEME_STYLES, THEME_TEMPLATES, type ThemeTemplate } from '@repo/contracts';
import { useDeferredValue, useEffect, useState } from 'react';
import { industryPhoto } from './photos';
import { inr, TemplateCard } from './template-card';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg';

const perIndustry = THEME_STYLES.length;
const displayHeading =
  'font-[family-name:var(--font-display)] text-[2rem] leading-[1.08] font-normal tracking-[-0.03em] sm:text-[2.75rem]';
const PAGE = 24;

type SortKey = 'default' | 'name-az' | 'name-za' | 'price-low' | 'price-high';
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: 'Default' },
  { value: 'name-az', label: 'Name A → Z' },
  { value: 'name-za', label: 'Name Z → A' },
  { value: 'price-low', label: 'Price: Low → High' },
  { value: 'price-high', label: 'Price: High → Low' },
];

type PriceTier = '' | 'free' | 'low' | 'premium';
const PRICE_TIERS: { value: PriceTier; label: string; count: number }[] = [
  { value: '', label: 'All prices', count: THEME_TEMPLATES.length },
  { value: 'free', label: 'Free', count: THEME_TEMPLATES.filter((t) => !t.premium).length },
  {
    value: 'low',
    label: 'Low cost',
    count: THEME_TEMPLATES.filter((t) => t.premium && t.premium.price < 99_900).length,
  },
  {
    value: 'premium',
    label: 'Premium',
    count: THEME_TEMPLATES.filter((t) => t.premium && t.premium.price >= 99_900).length,
  },
];

function sortTemplates(list: ThemeTemplate[], key: SortKey): ThemeTemplate[] {
  if (key === 'default') return list;
  const sorted = [...list];
  switch (key) {
    case 'name-az':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-za':
      return sorted.sort((a, b) => b.name.localeCompare(a.name));
    case 'price-low':
      return sorted.sort((a, b) => (a.premium?.price ?? 0) - (b.premium?.price ?? 0));
    case 'price-high':
      return sorted.sort((a, b) => (b.premium?.price ?? 0) - (a.premium?.price ?? 0));
  }
}

function matchesTier(t: ThemeTemplate, tier: PriceTier): boolean {
  if (!tier) return true;
  if (tier === 'free') return !t.premium;
  if (tier === 'low') return !!t.premium && t.premium.price < 99_900;
  return !!t.premium && t.premium.price >= 99_900;
}

/** Client-side filters (look, industry, style, search) over the full template catalog. */
export function TemplateGallery({
  initialIndustry,
  initialStyle,
  initialLook,
  demoStoreUrl,
  signupUrl,
}: {
  initialIndustry: string;
  initialStyle: string;
  initialLook: string;
  demoStoreUrl: string;
  signupUrl: string;
}) {
  const [industry, setIndustry] = useState(initialIndustry);
  const [style, setStyle] = useState(initialStyle);
  const [lookId, setLookId] = useState(initialLook);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('default');
  const [tier, setTier] = useState<PriceTier>('');
  const [cols, setCols] = useState<2 | 3>(3);
  const search = useDeferredValue(query.trim().toLowerCase());

  // Keep the address shareable without a navigation.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of [
      ['industry', industry],
      ['style', style],
      ['look', lookId],
    ] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
  }, [industry, style, lookId]);

  const look = TEMPLATE_LOOKS.find((l) => l.id === lookId);
  const lookStyles: readonly string[] | undefined = look?.styles;
  const stylePills = lookStyles
    ? THEME_STYLES.filter((s) => lookStyles.includes(s.id))
    : THEME_STYLES;
  const filtered = THEME_TEMPLATES.filter(
    (t) =>
      (!lookStyles || lookStyles.includes(t.style)) &&
      (!industry || t.industry === industry) &&
      (!style || t.style === style) &&
      matchesTier(t, tier) &&
      (!search ||
        `${t.name} ${t.industryLabel} ${t.styleLabel} ${t.description}`
          .toLowerCase()
          .includes(search)),
  );
  const shown = sortTemplates(filtered, sort);
  const freeCount = shown.filter((t) => !t.premium).length;
  const paidCount = shown.length - freeCount;
  // Rendered a page at a time (every card is a full miniature store); new filters start over.
  const filterKey = `${industry}|${style}|${lookId}|${search}|${tier}|${sort}`;
  const [more, setMore] = useState({ key: filterKey, count: PAGE });
  const count = more.key === filterKey ? more.count : PAGE;
  const clear = () => {
    setIndustry('');
    setStyle('');
    setLookId('');
    setQuery('');
    setTier('');
    setSort('default');
  };

  return (
    <section aria-label="Template catalog" className="bg-mk-surface pb-24">
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className={`text-mk-fg ${displayHeading}`}>Browse every template</h2>
          <p className="text-sm text-mk-muted tabular-nums">
            {THEME_TEMPLATES.length} templates · {THEME_TEMPLATES.filter((t) => !t.premium).length} free · {THEME_TEMPLATES.filter((t) => !!t.premium).length} paid
          </p>
        </div>
        <ul aria-label="Looks" className="mt-6 flex flex-wrap gap-2">
          {[{ id: '', label: 'All looks' }, ...TEMPLATE_LOOKS].map((l) => (
            <li key={l.id}>
              <button
                type="button"
                aria-pressed={lookId === l.id}
                onClick={() => {
                  setLookId(l.id);
                  setStyle('');
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${focusRing} ${
                  lookId === l.id
                    ? 'bg-mk-fg text-mk-bg ring-mk-fg'
                    : 'text-mk-fg-soft ring-mk-line hover:bg-mk-surface-2'
                }`}
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>
        <ul aria-label="Price tier" className="mt-4 flex flex-wrap gap-2">
          {PRICE_TIERS.map((p) => (
            <li key={p.value}>
              <button
                type="button"
                aria-pressed={tier === p.value}
                onClick={() => setTier(p.value)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${focusRing} ${
                  tier === p.value
                    ? 'bg-mk-accent text-white ring-mk-accent'
                    : 'text-mk-fg-soft ring-mk-line hover:bg-mk-surface-2'
                }`}
              >
                {p.label}
                <span className="ml-1.5 text-xs opacity-60">{p.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <h3 className="mt-8 text-sm font-semibold text-mk-fg">Shop by industry</h3>
        <ul
          className="-mx-4 mt-4 flex gap-4 overflow-x-auto px-4 pb-3 sm:gap-5 lg:mx-0 lg:justify-between lg:overflow-visible lg:px-0"
          aria-label="Industries"
        >
          {[{ id: '', label: 'All' }, ...THEME_INDUSTRIES].map((i) => {
            const active = industry === i.id;
            return (
              <li key={i.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setIndustry(i.id)}
                  className={`group flex w-[4.75rem] flex-col items-center gap-2 rounded-2xl text-center ${focusRing}`}
                >
                  <span
                    className={`grid size-16 place-items-center overflow-hidden rounded-full ring-offset-2 transition ${
                      active
                        ? 'ring-2 ring-mk-line'
                        : 'ring-1 ring-mk-line group-hover:ring-mk-line'
                    } ${i.id ? 'bg-mk-surface-2' : 'bg-mk-fg text-mk-bg'}`}
                  >
                    {i.id ? (
                      <img
                        src={industryPhoto(i.id)}
                        alt=""
                        width={128}
                        height={128}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover transition duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                        className="size-6"
                      >
                        <path d="M3 4.25C3 3.56 3.56 3 4.25 3h3.5C8.44 3 9 3.56 9 4.25v3.5C9 8.44 8.44 9 7.75 9h-3.5C3.56 9 3 8.44 3 7.75v-3.5Zm8 0c0-.69.56-1.25 1.25-1.25h3.5c.69 0 1.25.56 1.25 1.25v3.5c0 .69-.56 1.25-1.25 1.25h-3.5C11.56 9 11 8.44 11 7.75v-3.5Zm-8 8c0-.69.56-1.25 1.25-1.25h3.5c.69 0 1.25.56 1.25 1.25v3.5C9 16.44 8.44 17 7.75 17h-3.5C3.56 17 3 16.44 3 15.75v-3.5Zm8 0c0-.69.56-1.25 1.25-1.25h3.5c.69 0 1.25.56 1.25 1.25v3.5c0 .69-.56 1.25-1.25 1.25h-3.5c-.69 0-1.25-.56-1.25-1.25v-3.5Z" />
                      </svg>
                    )}
                  </span>
                  <span
                    className={`text-xs leading-tight ${active ? 'font-semibold text-mk-fg' : 'font-medium text-mk-fg-soft'}`}
                  >
                    {i.id ? i.label.split(' & ')[0] : 'All'}
                    <span className="mt-0.5 block text-[11px] font-normal text-mk-dim">
                      {i.id ? perIndustry : THEME_TEMPLATES.length} templates
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sticky top-[4.5rem] z-30 mt-6 border-y border-mk-line bg-mk-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <ul
            aria-label="Styles"
            className="-mx-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,black_88%,transparent)] pr-10 lg:mx-0 lg:pl-0 [&::-webkit-scrollbar]:hidden"
          >
            {[{ id: '', label: 'All styles' }, ...stylePills].map((st) => (
              <li key={st.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={style === st.id}
                  onClick={() => setStyle(st.id)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${focusRing} ${
                    style === st.id
                      ? 'bg-mk-fg text-mk-bg'
                      : 'bg-mk-surface-2 text-mk-fg-soft hover:bg-mk-surface-2'
                  }`}
                >
                  {st.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <label className="relative flex-1 lg:w-56 lg:flex-none">
              <span className="sr-only">Search templates</span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mk-dim"
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates"
                className={`w-full rounded-full border-0 bg-mk-surface-2 py-2 pr-4 pl-10 text-sm text-mk-fg placeholder:text-mk-dim focus:bg-mk-surface-2 focus:ring-1 focus:ring-slate-900/20 ${focusRing}`}
              />
            </label>
            <label className="relative shrink-0">
              <span className="sr-only">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className={`appearance-none rounded-full bg-mk-surface-2 py-2 pr-8 pl-3.5 text-sm font-medium text-mk-fg-soft ring-1 ring-mk-line ${focusRing}`}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-mk-dim">
                <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </label>
            <div className="hidden shrink-0 items-center rounded-full bg-mk-surface-2 p-0.5 ring-1 ring-mk-line sm:flex">
              <button
                type="button"
                aria-label="3-column grid"
                onClick={() => setCols(3)}
                className={`rounded-full p-1.5 transition ${cols === 3 ? 'bg-mk-fg text-mk-bg' : 'text-mk-dim hover:text-mk-fg'}`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-4"><path d="M2 4.75C2 3.784 2.784 3 3.75 3h2.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 6.25 9h-2.5A1.75 1.75 0 0 1 2 7.25v-2.5Zm6 0c0-.966.784-1.75 1.75-1.75h2.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 12.25 9h-2.5A1.75 1.75 0 0 1 8 7.25v-2.5Zm6 0c0-.966.784-1.75 1.75-1.75h.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 16.25 9h-.5A1.75 1.75 0 0 1 14 7.25v-2.5ZM2 12.75c0-.966.784-1.75 1.75-1.75h2.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 6.25 17h-2.5A1.75 1.75 0 0 1 2 15.25v-2.5Zm6 0c0-.966.784-1.75 1.75-1.75h2.5c.966 0 1.75.784 1.75 1.75v2.5a1.75 1.75 0 0 1-1.75 1.75h-2.5A1.75 1.75 0 0 1 8 15.25v-2.5Zm6 0c0-.966.784-1.75 1.75-1.75h.5c.966 0 1.75.784 1.75 1.75v2.5a1.75 1.75 0 0 1-1.75 1.75h-.5A1.75 1.75 0 0 1 14 15.25v-2.5Z" /></svg>
              </button>
              <button
                type="button"
                aria-label="2-column grid"
                onClick={() => setCols(2)}
                className={`rounded-full p-1.5 transition ${cols === 2 ? 'bg-mk-fg text-mk-bg' : 'text-mk-dim hover:text-mk-fg'}`}
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-4"><path d="M2 4.75C2 3.784 2.784 3 3.75 3h4.5c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 8.25 17h-4.5A1.75 1.75 0 0 1 2 15.25V4.75ZM12 4.75c0-.966.784-1.75 1.75-1.75h2.5c.966 0 1.75.784 1.75 1.75v10.5a1.75 1.75 0 0 1-1.75 1.75h-2.5a1.75 1.75 0 0 1-1.75-1.75V4.75Z" /></svg>
              </button>
            </div>
            <p aria-live="polite" className="shrink-0 text-sm font-medium text-mk-muted tabular-nums">
              {shown.length}{shown.length === 1 ? ' template' : ''}{freeCount > 0 && paidCount > 0 ? ` (${freeCount} free, ${paidCount} paid)` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {shown.length === 0 ? (
          <div className="rounded-[1.75rem] bg-mk-surface py-24 text-center">
            <p className="text-lg font-semibold text-mk-fg">No templates match those filters.</p>
            <button
              type="button"
              onClick={clear}
              className={`mt-4 rounded-full bg-mk-fg px-5 py-2 text-sm font-semibold text-mk-bg hover:opacity-85 ${focusRing}`}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <ul className={`grid gap-x-7 gap-y-14 sm:grid-cols-2 ${cols === 3 ? 'lg:grid-cols-3' : ''}`}>
              {shown.slice(0, count).map((t) => (
                <li key={t.id}>
                  <TemplateCard template={t} demoStoreUrl={demoStoreUrl} signupUrl={signupUrl} />
                </li>
              ))}
            </ul>
            {shown.length > count ? (
              <div className="mt-14 flex flex-col items-center gap-3">
                <p className="text-sm text-mk-dim">
                  Showing {count} of {shown.length}
                </p>
                <button
                  type="button"
                  onClick={() => setMore({ key: filterKey, count: count + PAGE })}
                  className={`rounded-full bg-mk-fg px-6 py-2.5 text-sm font-semibold text-mk-bg transition hover:opacity-85 ${focusRing}`}
                >
                  Show more templates
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
