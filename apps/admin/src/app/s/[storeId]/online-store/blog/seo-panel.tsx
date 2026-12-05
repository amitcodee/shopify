'use client';

import type { SeoCheck } from '@repo/contracts';
import { useState } from 'react';
import { Icon } from '@/components/icons';

/** Score ring: red under 50, amber under 80, green from 80. */
export function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Score ${score} out of 100`}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dasharray 400ms ease' }}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="fill-slate-900 text-sm font-semibold"
      >
        {score}
      </text>
    </svg>
  );
}

function CheckList({ checks }: { checks: SeoCheck[] }) {
  return (
    <ul className="space-y-2.5">
      {checks.map((c) => (
        <li key={c.id} className="flex gap-2.5">
          <span
            className={`mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full ${c.ok ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'}`}
            aria-hidden="true"
          >
            {c.ok ? (
              <Icon name="check" className="h-3 w-3" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
            )}
          </span>
          <div className="min-w-0">
            <p
              className={`text-[13px] leading-5 ${c.ok ? 'text-slate-500' : 'font-medium text-slate-800'}`}
            >
              <span className="sr-only">{c.ok ? 'Done: ' : 'To do: '}</span>
              {c.label}
            </p>
            {!c.ok ? <p className="text-xs leading-5 text-slate-500">{c.hint}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SeoScoreCard({ checks, score }: { checks: SeoCheck[]; score: number }) {
  const [tab, setTab] = useState<'search' | 'answer'>('search');
  const groups = {
    search: checks.filter((c) => c.group === 'search'),
    answer: checks.filter((c) => c.group === 'answer'),
  };
  const done = (g: SeoCheck[]) => `${g.filter((c) => c.ok).length}/${g.length}`;
  const verdict =
    score >= 80
      ? 'Ready to rank and be cited'
      : score >= 50
        ? 'Good start, a few fixes left'
        : 'Needs work before publishing';
  return (
    <section className="rounded-xl border border-slate-200/90 bg-white shadow-card">
      <header className="flex items-center gap-4 px-5 pt-4 pb-3">
        <ScoreRing score={score} />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">SEO &amp; AI readiness</h2>
          <p className="text-[13px] leading-5 text-slate-500">{verdict}</p>
        </div>
      </header>
      <div
        role="tablist"
        aria-label="Check groups"
        className="mx-5 grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-xs font-medium"
      >
        {(['search', 'answer'] as const).map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={tab === g}
            onClick={() => setTab(g)}
            className={`rounded-md px-2 py-1.5 ${tab === g ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {g === 'search' ? 'Google search' : 'AI answers'} · {done(groups[g])}
          </button>
        ))}
      </div>
      <div className="px-5 pt-4 pb-5" role="tabpanel">
        {tab === 'answer' ? (
          <p className="mb-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs leading-5 text-indigo-900">
            ChatGPT, Gemini, Perplexity and Google AI Overviews quote pages that answer clearly,
            summarise and mark up questions. Your post also gets a Markdown copy and an llms.txt
            entry for them.
          </p>
        ) : null}
        <CheckList checks={groups[tab]} />
      </div>
    </section>
  );
}

const counter = (n: number, min: number, max: number) =>
  n === 0 ? 'text-slate-400' : n < min || n > max ? 'text-amber-600' : 'text-green-600';

/** Google result preview plus the fields that drive it. */
export function SearchPreview({
  storeHost,
  handle,
  title,
  seoTitle,
  seoDescription,
  excerpt,
  publishedLabel,
}: {
  storeHost: string;
  handle: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  publishedLabel: string | null;
}) {
  const shownTitle = seoTitle || title || 'Your post title';
  const desc = seoDescription || excerpt || 'Add a summary so shoppers know what they will learn.';
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3.5">
      <p className="flex items-center gap-2 text-xs text-slate-600">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100">
          <Icon name="globe" className="h-3.5 w-3.5 text-slate-500" />
        </span>
        <span className="truncate">
          {storeHost} › blog › {handle || 'post-url'}
        </span>
      </p>
      <p className="mt-1.5 text-[17px] leading-6 text-[#1a0dab]">{cut(shownTitle, 60)}</p>
      <p className="mt-0.5 text-[13px] leading-5 text-[#4d5156]">
        {publishedLabel ? <span className="text-slate-500">{publishedLabel} — </span> : null}
        {cut(desc, 160)}
      </p>
    </div>
  );
}

export function CharCount({ n, min, max }: { n: number; min: number; max: number }) {
  return (
    <span className={`text-xs tabular-nums ${counter(n, min, max)}`}>
      {n} / {max}
    </span>
  );
}

export function SocialPreview({
  storeHost,
  title,
  description,
  image,
}: {
  storeHost: string;
  title: string;
  description: string;
  image: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- uploaded media
        <img src={image} alt="" className="aspect-[1.91/1] w-full object-cover" />
      ) : (
        <div className="grid aspect-[1.91/1] place-items-center bg-slate-100 text-xs text-slate-400">
          Add a cover image for link previews
        </div>
      )}
      <div className="border-t border-slate-100 bg-slate-50 px-3 py-2">
        <p className="text-[11px] tracking-wide text-slate-500 uppercase">{storeHost}</p>
        <p className="truncate text-sm font-semibold text-slate-900">
          {title || 'Your post title'}
        </p>
        <p className="line-clamp-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}
