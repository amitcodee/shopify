'use client';

import {
  NEW_STYLES,
  TEMPLATE_LOOKS,
  THEME_INDUSTRIES,
  THEME_TEMPLATES,
  type ThemeTemplate,
} from '@repo/contracts';
import { TemplateScreen } from '@repo/template-preview';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { inr } from './template-card';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg';
const PAGE = 24;

type Sort = 'relevance' | 'newest' | 'price-asc' | 'price-desc' | 'name';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

/** Page numbers to show: first, last, and two either side of the current one, with gaps. */
function pageList(current: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, current - 2, current - 1, current, current + 1, current + 2]);
  const out: (number | null)[] = [];
  for (let n = 1; n <= pages; n++) {
    if (!keep.has(n)) continue;
    const last = out[out.length - 1];
    if (typeof last === 'number' && n - last > 1) out.push(null);
    out.push(n);
  }
  return out;
}

const isNew = (t: ThemeTemplate) => NEW_STYLES.includes(t.style);
const priceOf = (t: ThemeTemplate) => t.premium?.price ?? 0;
const lookOf = (t: ThemeTemplate) =>
  TEMPLATE_LOOKS.find((l) => (l.styles as readonly string[]).includes(t.style))?.id ?? '';

/** Relevance: new designs first, then free before paid, keeping catalog order otherwise. */
function sortTemplates(list: ThemeTemplate[], sort: Sort): ThemeTemplate[] {
  const out = [...list];
  switch (sort) {
    case 'relevance':
      return out.sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || priceOf(a) - priceOf(b));
    case 'newest':
      return out.sort((a, b) => Number(isNew(b)) - Number(isNew(a)));
    case 'price-asc':
      return out.sort((a, b) => priceOf(a) - priceOf(b));
    case 'price-desc':
      return out.sort((a, b) => priceOf(b) - priceOf(a));
    case 'name':
      return out.sort((a, b) => a.name.localeCompare(b.name));
  }
}

interface Filters {
  price: string[];
  industry: string[];
  look: string[];
}

const GROUPS: {
  key: keyof Filters;
  title: string;
  options: { id: string; label: string }[];
  match: (t: ThemeTemplate, id: string) => boolean;
}[] = [
  {
    key: 'price',
    title: 'Price',
    options: [
      { id: 'free', label: 'Free' },
      { id: 'paid', label: 'Paid' },
    ],
    match: (t, id) => (id === 'free' ? !t.premium : !!t.premium),
  },
  {
    key: 'industry',
    title: 'Industry',
    options: THEME_INDUSTRIES.map((i) => ({ id: i.id, label: i.label })),
    match: (t, id) => t.industry === id,
  },
  {
    key: 'look',
    title: 'Look',
    options: TEMPLATE_LOOKS.map((l) => ({ id: l.id, label: l.label })),
    match: (t, id) => lookOf(t) === id,
  },
];

function matches(t: ThemeTemplate, filters: Filters): boolean {
  return GROUPS.every(
    (g) => filters[g.key].length === 0 || filters[g.key].some((id) => g.match(t, id)),
  );
}

function Chevron({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className={`size-4 ${className}`}
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/** One template: a tall page preview that scrolls on hover, with its name and price. */
function Card({ template: t, priority }: { template: ThemeTemplate; priority: boolean }) {
  return (
    <a href={`/templates/${t.id}`} className={`group/template block rounded-xl ${focusRing}`}>
      <span className="block overflow-hidden rounded-xl bg-mk-surface-2 ring-1 ring-mk-line transition duration-300 group-hover/template:shadow-[0_24px_50px_-28px_rgb(5_15_30/0.55)]">
        <TemplateScreen template={t} height="clamp(19rem, 27vw, 26rem)" priority={priority} />
      </span>
      <span className="mt-3 block text-base font-semibold text-mk-fg">{t.name}</span>
      <span className="mt-1 flex items-center gap-2 text-sm text-mk-muted">
        <span className="tabular-nums">{t.premium ? inr(t.premium.price) : 'Free'}</span>
        {isNew(t) ? (
          <span className="rounded border border-mk-line px-1.5 py-px text-[0.6875rem] font-semibold tracking-wide text-mk-fg-soft uppercase">
            New
          </span>
        ) : null}
        <span className="truncate text-mk-dim">· {t.industryLabel.split(' & ')[0]}</span>
      </span>
    </a>
  );
}

/** The template store: Shopify-style sidebar filters, sort, a three-column grid and pages. */
export function TemplateGallery({
  initial,
}: {
  initial: Filters & { sort: string; page: number; q: string };
}) {
  const [filters, setFilters] = useState<Filters>({
    price: initial.price,
    industry: initial.industry,
    look: initial.look,
  });
  const [sort, setSort] = useState<Sort>(
    SORTS.some((s) => s.value === initial.sort) ? (initial.sort as Sort) : 'relevance',
  );
  const [query, setQuery] = useState(initial.q);
  const [page, setPage] = useState(Math.max(1, initial.page));
  const search = useDeferredValue(query.trim().toLowerCase());
  const top = useRef<HTMLDivElement>(null);

  const shown = sortTemplates(
    THEME_TEMPLATES.filter(
      (t) =>
        matches(t, filters) &&
        (!search || `${t.name} ${t.industryLabel} ${t.styleLabel}`.toLowerCase().includes(search)),
    ),
    sort,
  );
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE;
  const visible = shown.slice(from, from + PAGE);
  const active = GROUPS.flatMap((g) =>
    filters[g.key].map((id) => ({
      key: g.key,
      id,
      label: g.options.find((o) => o.id === id)?.label ?? id,
    })),
  );

  // Keep the address shareable without a navigation.
  useEffect(() => {
    const url = new URL(window.location.href);
    const set = (key: string, value: string) =>
      value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    set('price', filters.price.join(','));
    set('industry', filters.industry.join(','));
    set('look', filters.look.join(','));
    set('sort', sort === 'relevance' ? '' : sort);
    set('page', current > 1 ? String(current) : '');
    set('q', search);
    window.history.replaceState(null, '', url);
  }, [filters, sort, current, search]);

  const toggle = (key: keyof Filters, id: string) => {
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id],
    }));
    setPage(1);
  };
  const clearAll = () => {
    setFilters({ price: [], industry: [], look: [] });
    setQuery('');
    setPage(1);
  };
  const goTo = (n: number) => {
    setPage(n);
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sidebar = (
    <div className="space-y-1">
      <label className="relative mb-5 block">
        <span className="sr-only">Search templates</span>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mk-dim"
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
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search templates"
          className={`w-full rounded-lg border-0 bg-mk-surface py-2.5 pr-3 pl-9 text-sm text-mk-fg ring-1 ring-mk-line placeholder:text-mk-dim ${focusRing}`}
        />
      </label>
      {GROUPS.map((g) => (
        <details key={g.key} open className="group border-b border-mk-line py-4 first-of-type:pt-0">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between rounded text-base font-semibold text-mk-fg [&::-webkit-details-marker]:hidden ${focusRing}`}
          >
            {g.title}
            <Chevron className="text-mk-muted transition group-open:rotate-180" />
          </summary>
          <ul className="mt-3 space-y-1">
            {g.options.map((o) => {
              const count = THEME_TEMPLATES.filter((t) => g.match(t, o.id)).length;
              const checked = filters[g.key].includes(o.id);
              return (
                <li key={o.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-md py-1 text-[0.9375rem] text-mk-fg-soft hover:text-mk-fg">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(g.key, o.id)}
                      className="size-4 shrink-0 rounded border-mk-line accent-[var(--color-mk-action)]"
                    />
                    <span className="flex-1">{o.label}</span>
                    <span className="text-sm text-mk-dim tabular-nums">{count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );

  return (
    <div ref={top} className="scroll-mt-24 grid gap-10 lg:grid-cols-[15.5rem_1fr] xl:gap-14">
      <aside aria-label="Filters" className="hidden lg:block">
        {sidebar}
      </aside>

      <div className="min-w-0">
        <details className="group mb-6 rounded-xl ring-1 ring-mk-line lg:hidden">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-mk-fg [&::-webkit-details-marker]:hidden ${focusRing}`}
          >
            Filters{active.length ? ` (${active.length})` : ''}
            <Chevron className="text-mk-muted transition group-open:rotate-180" />
          </summary>
          <div className="border-t border-mk-line px-4 py-4">{sidebar}</div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p aria-live="polite" className="text-base text-mk-muted tabular-nums">
            {shown.length === 0
              ? 'No templates'
              : `${from + 1}–${from + visible.length} of ${shown.length} templates`}
          </p>
          <label className="relative flex items-center rounded-lg bg-mk-surface ring-1 ring-mk-line focus-within:ring-mk-fg">
            <span className="pl-3.5 text-sm text-mk-dim">Sort</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as Sort);
                setPage(1);
              }}
              className="cursor-pointer appearance-none border-0 bg-transparent py-2.5 pr-9 pl-2 text-sm font-medium text-mk-fg focus:ring-0"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute right-3 text-mk-muted" />
          </label>
        </div>

        {active.length ? (
          <ul className="mt-4 flex flex-wrap items-center gap-2">
            {active.map((a) => (
              <li key={`${a.key}-${a.id}`}>
                <button
                  type="button"
                  onClick={() => toggle(a.key, a.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full bg-mk-surface-2 px-3 py-1 text-sm text-mk-fg ring-1 ring-mk-line hover:ring-mk-fg ${focusRing}`}
                >
                  {a.label}
                  <span aria-hidden="true">×</span>
                  <span className="sr-only">Remove filter</span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={clearAll}
                className={`rounded px-2 py-1 text-sm font-medium text-mk-fg underline underline-offset-4 ${focusRing}`}
              >
                Clear all
              </button>
            </li>
          </ul>
        ) : null}

        {visible.length === 0 ? (
          <div className="mt-8 rounded-2xl py-24 text-center ring-1 ring-mk-line">
            <p className="text-base font-semibold text-mk-fg">No templates match those filters.</p>
            <button
              type="button"
              onClick={clearAll}
              className={`mt-4 rounded-lg bg-mk-action px-4 py-2 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover ${focusRing}`}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="mt-6 grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((t, i) => (
              <li key={t.id}>
                <Card template={t} priority={i < 3} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 ? (
          <nav aria-label="Pages" className="mt-16 flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={current === 1}
              onClick={() => goTo(current - 1)}
              className={`rounded-lg px-3 py-2 text-sm font-medium text-mk-fg hover:bg-mk-surface-2 disabled:pointer-events-none disabled:opacity-40 ${focusRing}`}
            >
              ← Previous
            </button>
            {pageList(current, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-sm text-mk-dim">
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  aria-current={n === current ? 'page' : undefined}
                  onClick={() => goTo(n)}
                  className={`size-10 rounded-lg text-sm font-semibold tabular-nums ${focusRing} ${
                    n === current
                      ? 'bg-mk-action text-mk-on-action'
                      : 'text-mk-fg-soft hover:bg-mk-surface-2'
                  }`}
                >
                  {n}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={current === pages}
              onClick={() => goTo(current + 1)}
              className={`rounded-lg px-3 py-2 text-sm font-medium text-mk-fg hover:bg-mk-surface-2 disabled:pointer-events-none disabled:opacity-40 ${focusRing}`}
            >
              Next →
            </button>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
