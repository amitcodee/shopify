'use client';

import { type KeyboardEvent, useId, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { inputClass } from '@/components/ui';

const MAX_TAGS = 50;

/** Tags typed as chips: Enter or comma adds, Backspace removes the last, suggestions below. */
export function TagInput({
  value,
  onChange,
  suggestions = [],
  disabled,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  disabled?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const query = draft.trim().toLowerCase();
  const matches = useMemo(() => {
    const taken = new Set(value);
    return suggestions.filter((s) => !taken.has(s) && (!query || s.includes(query))).slice(0, 8);
  }, [suggestions, value, query]);

  function add(raw: string) {
    const parts = raw
      .split(',')
      .map((t) => t.trim().toLowerCase().slice(0, 40))
      .filter(Boolean);
    if (!parts.length) return;
    onChange([...new Set([...value, ...parts])].slice(0, MAX_TAGS));
    setDraft('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') {
      if (!draft.trim()) return;
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <div
        onClick={() => inputRef.current?.focus()}
        className={`${inputClass} flex min-h-[38px] w-full cursor-text flex-wrap items-center gap-1.5 px-2 py-1.5`}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-slate-100 py-0.5 pr-1 pl-2 text-[13px] text-slate-800 ring-1 ring-slate-200"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((t) => t !== tag));
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <Icon name="close" className="h-3 w-3" strokeWidth={2.25} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          aria-label="Add tag"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={`${id}-list`}
          value={draft}
          disabled={disabled || value.length >= MAX_TAGS}
          onChange={(e) => {
            const next = e.target.value;
            if (next.includes(',')) add(next);
            else setDraft(next);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            // Let a click on a suggestion land first.
            window.setTimeout(() => setOpen(false), 120);
            if (draft.trim()) add(draft);
          }}
          onKeyDown={onKeyDown}
          placeholder={value.length ? '' : 'summer, cotton, new-arrival'}
          className="min-w-[8rem] flex-1 border-0 bg-transparent p-0.5 text-sm outline-none placeholder:text-slate-400 focus:ring-0"
        />
      </div>
      {open && matches.length > 0 ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {matches.map((tag) => (
            <li key={tag} role="option" aria-selected={false}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  add(tag);
                  inputRef.current?.focus();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50"
              >
                <Icon name="plus" className="h-3.5 w-3.5 text-slate-400" />
                {tag}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export interface CollectionOption {
  id: string;
  title: string;
  ruleTag: string | null;
}

/**
 * Manual collections as a searchable checklist; automated ones are listed read-only with
 * whether the product's tags put it in them.
 */
export function CollectionPicker({
  collections,
  value,
  onChange,
  tags,
  disabled,
  manageHref,
}: {
  collections: CollectionOption[];
  value: string[];
  onChange: (ids: string[]) => void;
  tags: string[];
  disabled?: boolean;
  manageHref?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const manual = collections.filter((c) => !c.ruleTag);
  const automated = collections.filter((c) => c.ruleTag && tags.includes(c.ruleTag));
  const byId = new Map(collections.map((c) => [c.id, c]));
  const q = query.trim().toLowerCase();
  const shown = manual.filter((c) => !q || c.title.toLowerCase().includes(q));

  const toggle = (cid: string) =>
    onChange(value.includes(cid) ? value.filter((v) => v !== cid) : [...value, cid]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <button
          type="button"
          disabled={disabled || manual.length === 0}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen((o) => !o)}
          className={`${inputClass} flex w-full items-center justify-between gap-2 py-2 text-left text-sm`}
        >
          <span className={value.length ? 'text-slate-900' : 'text-slate-400'}>
            {manual.length === 0
              ? 'No manual collections yet'
              : value.length
                ? `${value.length} selected`
                : 'Choose collections'}
          </span>
          <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
        </button>
        {open ? (
          <div
            id={`${id}-panel`}
            className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
            }}
          >
            <div className="border-b border-slate-100 p-2">
              <input
                autoFocus
                aria-label="Search collections"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search collections"
                className={`${inputClass} w-full py-1.5 text-sm`}
              />
            </div>
            <ul className="max-h-60 overflow-auto py-1">
              {shown.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={value.includes(c.id)}
                      onChange={() => toggle(c.id)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    {c.title}
                  </label>
                </li>
              ))}
              {shown.length === 0 ? (
                <li className="px-3 py-2 text-sm text-slate-500">No collections match.</li>
              ) : null}
            </ul>
            <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2">
              {manageHref ? (
                <a
                  href={manageHref}
                  className="text-[13px] font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Manage collections
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[13px] font-medium text-slate-600 hover:text-slate-900"
              >
                Done
              </button>
            </div>
          </div>
        ) : null}
      </div>
      {value.length || automated.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((cid) => (
            <li
              key={cid}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-50 py-0.5 pr-1 pl-2 text-[13px] text-indigo-800 ring-1 ring-indigo-200"
            >
              {byId.get(cid)?.title ?? 'Unknown collection'}
              <button
                type="button"
                aria-label={`Remove from ${byId.get(cid)?.title ?? 'collection'}`}
                disabled={disabled}
                onClick={() => toggle(cid)}
                className="rounded p-0.5 text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700"
              >
                <Icon name="close" className="h-3 w-3" strokeWidth={2.25} />
              </button>
            </li>
          ))}
          {automated.map((c) => (
            <li
              key={c.id}
              title={`Included automatically: tagged “${c.ruleTag}”`}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[13px] text-slate-700 ring-1 ring-slate-200"
            >
              <Icon name="sparkles" className="h-3 w-3 text-slate-500" />
              {c.title}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** "42 / 70" under SEO fields, amber past the recommended length. */
export function CharCount({ value, max, ideal }: { value: string; max: number; ideal: number }) {
  const n = value.length;
  return (
    <span
      className={`text-xs tabular-nums ${n > ideal ? 'text-amber-700' : 'text-slate-400'}`}
      aria-live="polite"
    >
      {n} / {max}
      {n > ideal ? ' · may be cut off in search results' : ''}
    </span>
  );
}
