'use client';

import {
  isPaidHeroLayout,
  RETIRED_STYLES,
  THEME_STYLES,
  type Theme,
  type ThemeSettings,
} from '@repo/contracts';
import { useParams } from 'next/navigation';
import { createContext, useContext, useId, useRef, useState } from 'react';
import { uploadThemeAssetAction } from './actions';
import { COLUMNS, type EditorField } from './editor-schema';

/** Paid design styles this store may use (bought, in its plan, or already live). */
export const OwnedStylesContext = createContext<ReadonlySet<string>>(new Set());

const styleLabel = (id: string) => THEME_STYLES.find((s) => s.id === id)?.label ?? id;

const control =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs ' +
  'placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 ' +
  'disabled:bg-slate-50 disabled:text-slate-500';

/** One setting control, bound to the theme being edited. */
export function FieldControl({
  field,
  theme,
  onChange,
  disabled,
}: {
  field: EditorField;
  theme: Theme;
  onChange: (next: Theme) => void;
  disabled: boolean;
}) {
  const id = useId();
  const s = theme.settings;
  const set = <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) =>
    onChange({ ...theme, settings: { ...s, [key]: value } });

  if (field.type === 'toggle') {
    const on = s[field.key];
    return (
      <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-3 py-1">
        <span className="text-sm text-slate-700">{field.label}</span>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={on}
          disabled={disabled}
          onClick={() => set(field.key, !on)}
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50 ${
            on ? 'bg-indigo-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
              on ? 'translate-x-4' : ''
            }`}
          />
        </button>
      </label>
    );
  }

  if (field.type === 'color') {
    const value = s[field.key];
    return (
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm text-slate-700">
          {field.label}
        </label>
        <span className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-500 uppercase">{value}</span>
          <input
            id={id}
            type="color"
            value={value}
            disabled={disabled}
            onChange={(e) => set(field.key, e.target.value)}
            className="h-8 w-10 cursor-pointer rounded-md border border-slate-300 bg-white p-0.5"
          />
        </span>
      </div>
    );
  }

  if (field.type === 'image') {
    return (
      <ImageField
        id={id}
        label={field.label}
        help={field.help}
        value={s[field.key]}
        square={field.key === 'faviconUrl'}
        disabled={disabled}
        onChange={(url) => set(field.key, url)}
      />
    );
  }

  if (field.type === 'range') {
    if (field.requires && !s[field.requires]) return null;
    const value = s[field.key];
    return (
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor={id} className="text-xs font-medium text-slate-600">
            {field.label}
          </label>
          <span className="text-xs text-slate-500 tabular-nums">{value}px</span>
        </div>
        <input
          id={id}
          type="range"
          min={field.min}
          max={field.max}
          step={2}
          value={value}
          disabled={disabled}
          onChange={(e) => set(field.key, Number(e.target.value))}
          className="w-full accent-indigo-600"
        />
      </div>
    );
  }

  const label = (
    <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-600">
      {field.label}
    </label>
  );

  if (field.type === 'heroLayout') {
    return <HeroLayoutSelect id={id} label={label} theme={theme} set={set} disabled={disabled} />;
  }

  if (field.type === 'columns') {
    return (
      <div>
        {label}
        <div
          role="radiogroup"
          aria-label={field.label}
          className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1"
        >
          {COLUMNS.map((o) => {
            const active = String(s.gridColumns) === o.value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => set('gridColumns', Number(o.value))}
                className={`rounded-md py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (field.type === 'select') {
    return (
      <div>
        {label}
        <select
          id={id}
          className={control}
          value={s[field.key]}
          disabled={disabled}
          onChange={(e) => set(field.key, e.target.value as never)}
        >
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const value = s[field.key] ?? '';
  const counter = (
    <span className="mt-1 block text-right text-[11px] text-slate-400 tabular-nums">
      {value.length}/{field.max}
    </span>
  );
  return (
    <div>
      {label}
      {field.type === 'textarea' ? (
        <textarea
          id={id}
          rows={4}
          maxLength={field.max}
          className={control}
          value={value}
          placeholder={field.placeholder}
          disabled={disabled}
          onChange={(e) => set(field.key, e.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          maxLength={field.max}
          className={control}
          value={value}
          placeholder={field.placeholder}
          disabled={disabled}
          onChange={(e) => set(field.key, e.target.value)}
        />
      )}
      {counter}
    </div>
  );
}

/** Upload, replace or remove an image setting (logo, favicon). */
export function ImageField({
  id,
  label,
  help,
  value,
  square,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  value: string;
  square: boolean;
  disabled: boolean;
  onChange: (url: string) => void;
}) {
  const { storeId } = useParams<{ storeId: string }>();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File) {
    if (file.size > 20 * 1024 * 1024) {
      setError('Images must be 20 MB or smaller.');
      return;
    }
    setBusy(true);
    setError('');
    const form = new FormData();
    form.append('file', file);
    const result = await uploadThemeAssetAction(storeId, form);
    setBusy(false);
    if (result.ok) onChange(result.data.url);
    else setError(result.error);
  }

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      <div className="flex items-center gap-3">
        <div
          className={`grid shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:12px_12px] ${
            square ? 'h-12 w-12' : 'h-12 w-24'
          }`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- merchant upload, any size
            <img src={value} alt="" className="max-h-full max-w-full object-contain p-1" />
          ) : (
            <span className="text-[11px] text-slate-400">None</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50 disabled:opacity-50"
          >
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          </button>
          {value ? (
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => onChange('')}
              className="rounded-lg px-2 py-1.5 text-sm text-slate-500 hover:text-red-600 disabled:opacity-50"
            >
              Remove
            </button>
          ) : null}
        </div>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void upload(file);
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : help ? (
        <p className="mt-1.5 text-xs text-slate-500">{help}</p>
      ) : null}
    </div>
  );
}

/**
 * Hero layout: any design style's hero over the current template. Free layouts can be picked
 * straight away; paid ones are listed (so merchants know they exist) but need buying in Themes.
 */
function HeroLayoutSelect({
  id,
  label,
  theme,
  set,
  disabled,
}: {
  id: string;
  label: React.ReactNode;
  theme: Theme;
  set: <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => void;
  disabled: boolean;
}) {
  const owned = useContext(OwnedStylesContext);
  const s = theme.settings;
  const templateStyle = s.template.split('-').pop() ?? '';
  const candidates = THEME_STYLES.map((style) => style.id).filter(
    (styleId) => styleId !== templateStyle,
  );
  const usable = (styleId: string) => !isPaidHeroLayout(s.template, styleId) || owned.has(styleId);
  const classic = candidates.filter(
    (styleId) => (RETIRED_STYLES as readonly string[]).includes(styleId) && usable(styleId),
  );
  const yours = candidates.filter(
    (styleId) => !(RETIRED_STYLES as readonly string[]).includes(styleId) && usable(styleId),
  );
  const locked = candidates.filter(
    (styleId) => !(RETIRED_STYLES as readonly string[]).includes(styleId) && !usable(styleId),
  );
  return (
    <div>
      {label}
      <select
        id={id}
        className={control}
        value={s.heroLayout}
        disabled={disabled}
        onChange={(e) => set('heroLayout', e.target.value)}
      >
        <option value="">
          Template default{templateStyle ? ` (${styleLabel(templateStyle)})` : ''}
        </option>
        {yours.length > 0 ? (
          <optgroup label="Your designs">
            {yours.map((styleId) => (
              <option key={styleId} value={styleId}>
                {styleLabel(styleId)}
              </option>
            ))}
          </optgroup>
        ) : null}
        <optgroup label="Free layouts">
          {classic.map((styleId) => (
            <option key={styleId} value={styleId}>
              {styleLabel(styleId)}
            </option>
          ))}
        </optgroup>
        {locked.length > 0 ? (
          <optgroup label="Paid designs (buy in Themes to use)">
            {locked.map((styleId) => (
              <option key={styleId} value={styleId} disabled>
                {styleLabel(styleId)}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
      <p className="mt-1 text-xs text-slate-500">
        Changes only the top banner&apos;s arrangement. Colours and fonts stay with your template.
      </p>
    </div>
  );
}
