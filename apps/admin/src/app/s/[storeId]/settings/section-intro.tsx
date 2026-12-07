'use client';

import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/icons';

export interface SectionIntroItem {
  icon: IconName;
  title: string;
  body: string;
  help?: { href: string; label: string };
}

/**
 * A short explanation of the open settings section, keyed by its path after `/settings`
 * ('' is General). Built on the server (guide links need the marketing URL), shown here.
 */
export function SectionIntro({
  storeId,
  sections,
}: {
  storeId: string;
  sections: Record<string, SectionIntroItem>;
}) {
  const pathname = usePathname();
  const base = `/s/${storeId}/settings`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : '';
  const key = `/${rest.split('/')[1] ?? ''}`.replace(/^\/$/, '');
  const section = sections[key];
  if (!section || rest.split('/').length > 2) return null;
  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_12rem_at_0%_0%,rgb(99_102_241/0.07),transparent_60%)]"
      />
      <div className="relative flex flex-wrap items-start gap-4 p-5 sm:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-900 text-white shadow-sm">
          <Icon name={section.icon} className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-7 font-semibold tracking-tight text-slate-900">
            {section.title}
          </h2>
          <p className="mt-0.5 max-w-3xl text-sm leading-6 text-slate-500">{section.body}</p>
        </div>
        {section.help ? (
          <a
            href={section.help.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Icon name="book" className="h-3.5 w-3.5" />
            {section.help.label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}
