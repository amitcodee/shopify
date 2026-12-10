'use client';

import type { OrderBulkResult } from '@repo/contracts';
import { createContext, type ReactNode, useContext, useState, useTransition } from 'react';
import { bulkOrdersAction } from './actions';

type Selection = {
  selected: ReadonlySet<string>;
  toggle: (id: string) => void;
  setMany: (ids: readonly string[], on: boolean) => void;
  clear: () => void;
};

const SelectionContext = createContext<Selection | null>(null);

function useSelection(): Selection {
  const value = useContext(SelectionContext);
  if (!value) throw new Error('Order selection used outside <OrderSelection>.');
  return value;
}

/** Holds which orders on this page are ticked, for the bulk bar. */
export function OrderSelection({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const value: Selection = {
    selected,
    toggle: (id) =>
      setSelected((s) => {
        const next = new Set(s);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    setMany: (ids, on) =>
      setSelected((s) => {
        const next = new Set(s);
        for (const id of ids) {
          if (on) next.add(id);
          else next.delete(id);
        }
        return next;
      }),
    clear: () => setSelected(new Set()),
  };
  return <SelectionContext value={value}>{children}</SelectionContext>;
}

const box = 'h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600';

export function RowCheckbox({ id, label }: { id: string; label: string }) {
  const { selected, toggle } = useSelection();
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={selected.has(id)}
      onChange={() => toggle(id)}
      className={box}
    />
  );
}

export function SelectAll({ ids }: { ids: string[] }) {
  const { selected, setMany } = useSelection();
  const all = ids.length > 0 && ids.every((id) => selected.has(id));
  return (
    <input
      type="checkbox"
      aria-label="Select all orders on this page"
      checked={all}
      onChange={() => setMany(ids, !all)}
      className={box}
    />
  );
}

/** Appears once orders are ticked: fulfil, mark delivered, tag, print slips. */
export function BulkBar({ storeId }: { storeId: string }) {
  const { selected, clear } = useSelection();
  const [tag, setTag] = useState('');
  const [notify, setNotify] = useState(true);
  const [result, setResult] = useState<{ ok?: OrderBulkResult; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const ids = [...selected];
  if (ids.length === 0 && !result) return null;

  function run(action: 'fulfill' | 'deliver' | 'addTag' | 'removeTag') {
    start(async () => {
      const answer = await bulkOrdersAction(storeId, { orderIds: ids, action, tag, notify });
      setResult(answer);
      if (answer.ok) clear();
    });
  }

  const button =
    'rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-300 ring-inset hover:bg-slate-50 disabled:opacity-50';
  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="sticky bottom-4 z-20 mt-4 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur"
    >
      {ids.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-slate-900">{ids.length} selected</span>
          <button
            type="button"
            disabled={pending}
            onClick={() => run('fulfill')}
            className={button}
          >
            Mark as fulfilled
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run('deliver')}
            className={button}
          >
            Mark delivered
          </button>
          <a
            href={`/packing-slip/${storeId}?ids=${ids.join(',')}`}
            target="_blank"
            rel="noreferrer"
            className={button}
          >
            Print packing slips
          </a>
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden />
          <label className="sr-only" htmlFor="bulk-tag">
            Tag
          </label>
          <input
            id="bulk-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="Tag"
            maxLength={40}
            className="w-28 rounded-md border-0 px-2 py-1.5 text-xs ring-1 ring-slate-300 ring-inset focus:ring-2 focus:ring-indigo-600"
          />
          <button
            type="button"
            disabled={pending || !tag.trim()}
            onClick={() => run('addTag')}
            className={button}
          >
            Add tag
          </button>
          <button
            type="button"
            disabled={pending || !tag.trim()}
            onClick={() => run('removeTag')}
            className={button}
          >
            Remove tag
          </button>
          <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
              className={box}
            />
            Email customers
          </label>
          <button
            type="button"
            onClick={clear}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Clear
          </button>
        </div>
      ) : null}
      {result ? (
        <div role="status" className={`text-xs ${ids.length > 0 ? 'mt-2' : ''}`}>
          {result.error ? (
            <p className="text-red-700">{result.error}</p>
          ) : result.ok ? (
            <p className="text-slate-700">
              Updated {result.ok.updated} {result.ok.updated === 1 ? 'order' : 'orders'}.
              {result.ok.skipped.length > 0
                ? ` Skipped ${result.ok.skipped
                    .map((s) => `#${s.number} (${s.reason.replace(/\.$/, '')})`)
                    .join(', ')}.`
                : ''}{' '}
              <button
                type="button"
                onClick={() => setResult(null)}
                className="font-medium text-indigo-600 hover:underline"
              >
                Dismiss
              </button>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
