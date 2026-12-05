'use client';

import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';

/**
 * Category tabs filter the featured storefronts. Panels are
 * rendered on the server and passed in, so this component only tracks which one is showing.
 */
export function StoreTabs({ tabs }: { tabs: { id: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + tabs.length) % tabs.length;
    setActive(next);
    buttons.current[next]?.focus();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight sm:text-5xl">
          Templates by industry
        </h2>
        <div
          role="tablist"
          aria-label="Template categories"
          onKeyDown={onKey}
          className="flex max-w-full flex-wrap gap-1 rounded-2xl bg-mk-subtle p-1 ring-1 ring-mk-line"
        >
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              id={`store-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active === i}
              aria-controls={`store-panel-${tab.id}`}
              tabIndex={active === i ? 0 : -1}
              onClick={() => setActive(i)}
              className={`min-h-10 cursor-pointer rounded-xl px-3 text-sm font-semibold sm:px-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg ${
                active === i
                  ? 'bg-mk-action text-mk-on-action'
                  : 'text-mk-muted hover:bg-mk-surface-2'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`store-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`store-tab-${tab.id}`}
          hidden={active !== i}
          className="mt-6 sm:mt-8"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
