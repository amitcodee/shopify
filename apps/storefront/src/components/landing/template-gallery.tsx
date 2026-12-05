'use client';

import { THEME_INDUSTRIES, THEME_TEMPLATES } from '@repo/contracts';
import { useDeferredValue, useEffect, useState } from 'react';
import { TemplateCard } from './template-card';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg';
const PAGE = 24;

type Price = '' | 'free' | 'paid';
const PRICES: { value: Price; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
];

const countFor = (industry: string) =>
  industry ? THEME_TEMPLATES.filter((t) => t.industry === industry).length : THEME_TEMPLATES.length;

/** The catalog: filter by industry and price, search by name, shown a page at a time. */
export function TemplateGallery({
  initialIndustry,
  initialPrice,
  demoStoreUrl,
  signupUrl,
}: {
  initialIndustry: string;
  initialPrice: Price;
  demoStoreUrl: string;
  signupUrl: string;
}) {
  const [industry, setIndustry] = useState(initialIndustry);
  const [price, setPrice] = useState<Price>(initialPrice);
  const [query, setQuery] = useState('');
  const search = useDeferredValue(query.trim().toLowerCase());

  // Keep the address shareable without a navigation.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of [
      ['industry', industry],
      ['price', price],
    ] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
  }, [industry, price]);

  const shown = THEME_TEMPLATES.filter(
    (t) =>
      (!industry || t.industry === industry) &&
      (!price || (price === 'free' ? !t.premium : !!t.premium)) &&
      (!search ||
        `${t.name} ${t.industryLabel} ${t.styleLabel}`.toLowerCase().includes(search)),
  );
  const filterKey = `${industry}|${price}|${search}`;
  const [more, setMore] = useState({ key: filterKey, count: PAGE });
  const count = more.key === filterKey ? more.count : PAGE;

  return (
    <section aria-labelledby="catalog-title" className="bg-mk-surface pb-24">
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <h2 id="catalog-title" className="text-2xl font-semibold tracking-tight text-mk-fg">
          All templates
        </h2>

        <div className="mt-6 flex flex-col gap-4 border-b border-mk-line pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Price"
              className="inline-flex rounded-lg bg-mk-surface-2 p-1 ring-1 ring-mk-line"
            >
              {PRICES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  aria-pressed={price === p.value}
                  onClick={() => setPrice(p.value)}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${focusRing} ${
                    price === p.value
                      ? 'bg-mk-fg text-mk-bg shadow-sm'
                      : 'text-mk-fg-soft hover:text-mk-fg'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p aria-live="polite" className="text-sm text-mk-muted tabular-nums">
              {shown.length} {shown.length === 1 ? 'template' : 'templates'}
            </p>
          </div>
          <label className="relative w-full lg:w-72">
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or industry"
              className={`w-full rounded-lg border-0 bg-mk-surface-2 py-2 pr-3 pl-9 text-sm text-mk-fg ring-1 ring-mk-line placeholder:text-mk-dim ${focusRing}`}
            />
          </label>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_1fr]">
          <nav aria-label="Industries">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
              {[{ id: '', label: 'All industries' }, ...THEME_INDUSTRIES].map((i) => {
                const active = industry === i.id;
                return (
                  <li key={i.id} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setIndustry(i.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${focusRing} ${
                        active
                          ? 'bg-mk-fg font-semibold text-mk-bg'
                          : 'text-mk-fg-soft ring-1 ring-mk-line hover:bg-mk-surface-2 lg:ring-0'
                      }`}
                    >
                      <span className="whitespace-nowrap">{i.label}</span>
                      <span className={`text-xs tabular-nums ${active ? 'opacity-70' : 'text-mk-dim'}`}>
                        {countFor(i.id)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div>
            {shown.length === 0 ? (
              <div className="rounded-2xl py-24 text-center ring-1 ring-mk-line">
                <p className="text-base font-semibold text-mk-fg">No templates match.</p>
                <button
                  type="button"
                  onClick={() => {
                    setIndustry('');
                    setPrice('');
                    setQuery('');
                  }}
                  className={`mt-4 rounded-lg bg-mk-fg px-4 py-2 text-sm font-semibold text-mk-bg hover:opacity-85 ${focusRing}`}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.slice(0, count).map((t) => (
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
                {shown.length > count ? (
                  <div className="mt-14 flex flex-col items-center gap-3">
                    <p className="text-sm text-mk-dim">
                      Showing {count} of {shown.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMore({ key: filterKey, count: count + PAGE })}
                      className={`rounded-lg bg-mk-fg px-5 py-2.5 text-sm font-semibold text-mk-bg transition hover:opacity-85 ${focusRing}`}
                    >
                      Show more
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
