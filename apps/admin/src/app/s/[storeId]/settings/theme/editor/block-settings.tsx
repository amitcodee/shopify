'use client';

import { blockLink, type ThemeBlock, youtubeLink } from '@repo/contracts';
import { useId } from 'react';
import { Icon } from '@/components/icons';
import { BLOCK_DEFS, type BlockField } from './editor-schema';
import { ImageField } from './editor-fields';

const control =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs ' +
  'placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 ' +
  'disabled:bg-slate-50 disabled:text-slate-500';

type Item = Record<string, string>;

/** Settings of one content block, edited as a plain object and handed back whole. */
export function BlockSettings({
  block,
  onChange,
  disabled,
}: {
  block: ThemeBlock;
  onChange: (next: ThemeBlock) => void;
  disabled: boolean;
}) {
  const def = BLOCK_DEFS[block.type];
  const values = block as unknown as Record<string, unknown>;
  const set = (key: string, value: unknown) => onChange({ ...block, [key]: value } as ThemeBlock);
  return (
    <div className="space-y-4 p-4">
      <p className="text-xs leading-5 text-slate-500">{def.description}</p>
      {def.fields.map((field) => (
        <BlockFieldControl
          key={field.key}
          field={field}
          value={values[field.key]}
          disabled={disabled}
          onChange={(value) => set(field.key, value)}
        />
      ))}
    </div>
  );
}

function BlockFieldControl({
  field,
  value,
  disabled,
  onChange,
}: {
  field: BlockField;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
}) {
  const id = useId();
  const label = (
    <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-600">
      {field.label}
    </label>
  );

  if (field.kind === 'image') {
    return (
      <ImageField
        id={id}
        label={field.label}
        help={field.help}
        value={String(value ?? '')}
        square={false}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  if (field.kind === 'toggle') {
    return (
      <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
        <span className="text-sm text-slate-700">{field.label}</span>
        <input
          type="checkbox"
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 accent-indigo-600"
        />
      </label>
    );
  }

  if (field.kind === 'select') {
    return (
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">{field.label}</span>
        <div
          role="radiogroup"
          aria-label={field.label}
          className="flex gap-1 rounded-lg bg-slate-100 p-1"
        >
          {field.options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={value === o.value}
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                value === o.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (field.kind === 'items') {
    const items = (Array.isArray(value) ? value : []) as Item[];
    const update = (next: Item[]) => onChange(next);
    return (
      <div>
        <span className="mb-1.5 block text-xs font-medium text-slate-600">{field.label}</span>
        <ol className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <div className="mb-2 flex items-center gap-1">
                <span className="flex-1 text-xs font-semibold text-slate-500">
                  {field.itemLabel} {i + 1}
                </span>
                <button
                  type="button"
                  disabled={disabled || i === 0}
                  onClick={() => {
                    const next = [...items];
                    [next[i - 1], next[i]] = [next[i]!, next[i - 1]!];
                    update(next);
                  }}
                  className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:invisible"
                  aria-label={`Move ${field.itemLabel.toLowerCase()} ${i + 1} up`}
                >
                  <Icon name="arrowUp" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => update(items.filter((_, j) => j !== i))}
                  className="rounded p-1 text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${field.itemLabel.toLowerCase()} ${i + 1}`}
                >
                  <Icon name="trash" className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {field.fields.map((f) => (
                  <ItemInput
                    key={f.key}
                    label={f.label}
                    multiline={f.kind === 'textarea'}
                    max={f.max}
                    value={item[f.key] ?? ''}
                    disabled={disabled}
                    onChange={(v) =>
                      update(items.map((it, j) => (j === i ? { ...it, [f.key]: v } : it)))
                    }
                  />
                ))}
              </div>
            </li>
          ))}
        </ol>
        {items.length < field.max ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              update([...items, Object.fromEntries(field.fields.map((f) => [f.key, '']))])
            }
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2 text-sm font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-50"
          >
            <Icon name="plus" className="h-4 w-4" />
            Add {field.itemLabel.toLowerCase()}
          </button>
        ) : null}
      </div>
    );
  }

  const text = String(value ?? '');
  const check = field.kind === 'link' ? blockLink : field.kind === 'video' ? youtubeLink : null;
  const problem = check ? check.safeParse(text).error?.issues[0]?.message : undefined;
  return (
    <div>
      {label}
      {field.kind === 'textarea' ? (
        <textarea
          id={id}
          rows={5}
          maxLength={field.max}
          className={control}
          value={text}
          placeholder={field.placeholder}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={field.kind === 'link' || field.kind === 'video' ? 'url' : 'text'}
          inputMode={field.kind === 'link' || field.kind === 'video' ? 'url' : undefined}
          maxLength={field.max}
          className={control}
          value={text}
          placeholder={
            field.placeholder ?? (field.kind === 'link' ? '/collections/all' : undefined)
          }
          disabled={disabled}
          aria-invalid={problem ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {problem ? (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {problem}
        </p>
      ) : 'help' in field && field.help ? (
        <p className="mt-1 text-xs text-slate-500">{field.help}</p>
      ) : null}
    </div>
  );
}

function ItemInput({
  label,
  multiline,
  max,
  value,
  disabled,
  onChange,
}: {
  label: string;
  multiline: boolean;
  max: number;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium text-slate-500">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          maxLength={max}
          className={control}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          maxLength={max}
          className={control}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
