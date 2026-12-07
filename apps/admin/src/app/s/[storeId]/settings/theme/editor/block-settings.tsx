'use client';

import {
  anyVideoLink,
  blockLink,
  DEFAULT_SECTION_DESIGN,
  type SectionDesign,
  type ThemeBlock,
  youtubeLink,
} from '@repo/contracts';
import { useParams } from 'next/navigation';
import { type CSSProperties, type ReactNode, useEffect, useId, useState } from 'react';
import { Icon } from '@/components/icons';
import { listCollectionsAction } from './actions';
import { BLOCK_DEFS, type BlockField, type ItemField } from './editor-schema';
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
  colors,
  onApplyAll,
}: {
  block: ThemeBlock;
  onChange: (next: ThemeBlock) => void;
  disabled: boolean;
  colors?: { brand: string; accent: string; surface: string };
  onApplyAll?: (design: SectionDesign) => void;
}) {
  const def = BLOCK_DEFS[block.type];
  const values = block as unknown as Record<string, unknown>;
  const set = (key: string, value: unknown) => onChange({ ...block, [key]: value } as ThemeBlock);
  return (
    <div>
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
      <DesignSettings
        design={block.design}
        colors={colors}
        disabled={disabled}
        onChange={(design) => onChange({ ...block, design } as ThemeBlock)}
        onApplyAll={onApplyAll}
      />
    </div>
  );
}

const BACKGROUNDS: { value: SectionDesign['background']; label: string; swatch: string }[] = [
  {
    value: 'none',
    label: 'None',
    swatch: 'bg-[repeating-conic-gradient(#e2e8f0_0_25%,#fff_0_50%)] bg-[length:8px_8px]',
  },
  { value: 'surface', label: 'Panel', swatch: 'bg-[var(--swatch-surface)]' },
  { value: 'brand', label: 'Brand', swatch: 'bg-[var(--swatch-brand)]' },
  { value: 'accent', label: 'Accent', swatch: 'bg-[var(--swatch-accent)]' },
  { value: 'dark', label: 'Dark', swatch: 'bg-slate-900' },
  { value: 'light', label: 'White', swatch: 'bg-white' },
  {
    value: 'custom',
    label: 'Custom',
    swatch: 'bg-[conic-gradient(#f43f5e,#f59e0b,#22c55e,#3b82f6,#a855f7,#f43f5e)]',
  },
];

/**
 * Background (theme color, any color or a photo with an overlay), spacing, width and the
 * screens a block or homepage section shows on. Folded by default, open once anything is set.
 */
export function DesignSettings({
  design: value,
  onChange,
  disabled,
  colors,
  onApplyAll,
}: {
  design: SectionDesign | undefined;
  onChange: (next: SectionDesign) => void;
  disabled: boolean;
  /** Copies this style to every section and block on the homepage. */
  onApplyAll?: (design: SectionDesign) => void;
  /** Theme colors for the swatches. */
  colors?: { brand: string; accent: string; surface: string };
}) {
  const design = value ?? DEFAULT_SECTION_DESIGN;
  const changed = JSON.stringify(design) !== JSON.stringify(DEFAULT_SECTION_DESIGN);
  const [open, setOpen] = useState(changed);
  const set = <K extends keyof SectionDesign>(key: K, v: SectionDesign[K]) =>
    onChange({ ...design, [key]: v });
  const hasBand = design.background !== 'none' || Boolean(design.imageUrl);
  const framed = design.border !== 'none' || design.shadow !== 'none';
  const colorId = useId();
  const overlayId = useId();
  const imageId = useId();
  return (
    <div className="border-t border-slate-100">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        <Icon name="palette" className="h-4 w-4 text-slate-500" />
        <span className="flex-1">Style</span>
        {changed ? (
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
            Customized
          </span>
        ) : null}
        <Icon
          name="chevronDown"
          className={`h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div
          className="space-y-4 px-4 pb-5"
          style={
            {
              '--swatch-brand': colors?.brand ?? '#111827',
              '--swatch-accent': colors?.accent ?? '#4f46e5',
              '--swatch-surface': colors?.surface ?? '#f4f4f5',
            } as CSSProperties
          }
        >
          <GroupTitle first>Colors</GroupTitle>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Background</span>
            <div role="radiogroup" aria-label="Background" className="grid grid-cols-4 gap-1.5">
              {BACKGROUNDS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  role="radio"
                  aria-checked={design.background === b.value}
                  disabled={disabled}
                  onClick={() => set('background', b.value)}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 text-[11px] font-medium transition ${
                    design.background === b.value
                      ? 'border-indigo-500 bg-indigo-50/60 text-indigo-800 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className={`h-5 w-full rounded border border-slate-200 ${b.swatch}`} />
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          {design.background === 'custom' ? (
            <div className="flex items-center gap-2">
              <input
                id={colorId}
                type="color"
                value={design.color || '#f5f5f4'}
                disabled={disabled}
                onChange={(e) => set('color', e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
              />
              <label htmlFor={colorId} className="text-xs text-slate-600">
                Background color{' '}
                <span className="font-mono text-slate-500">{design.color || 'not set'}</span>
              </label>
            </div>
          ) : null}
          <ImageField
            id={imageId}
            label="Background image"
            help="Optional. Covers the whole section; text turns light over it."
            value={design.imageUrl}
            square={false}
            disabled={disabled}
            onChange={(url) => set('imageUrl', url)}
          />
          {design.imageUrl ? (
            <div>
              <label
                htmlFor={overlayId}
                className="mb-1.5 flex justify-between text-xs font-medium text-slate-600"
              >
                <span>Darken the image</span>
                <span className="tabular-nums text-slate-500">{design.overlay}%</span>
              </label>
              <input
                id={overlayId}
                type="range"
                min={0}
                max={90}
                step={5}
                value={design.overlay}
                disabled={disabled}
                onChange={(e) => set('overlay', Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          ) : null}
          <Segmented
            label="Text color"
            value={design.textColor}
            disabled={disabled}
            onChange={(v) => set('textColor', v)}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'custom', label: 'Custom' },
            ]}
          />
          {design.textColor === 'custom' ? (
            <ColorRow
              label="Text color"
              value={design.textHex}
              fallback="#18181b"
              disabled={disabled}
              onChange={(v) => set('textHex', v)}
            />
          ) : null}

          <GroupTitle>Size &amp; spacing</GroupTitle>
          <Segmented
            label="Width"
            value={design.width}
            disabled={disabled}
            onChange={(v) => set('width', v)}
            options={[
              { value: 'narrow', label: 'Narrow' },
              { value: 'contained', label: 'Page' },
              { value: 'full', label: 'Full screen' },
            ]}
          />
          {design.width === 'full' ? (
            <Segmented
              label="Side space"
              help="“Page” keeps the content in line with the rest of the page; “None” runs it to the screen edges."
              value={design.gutter}
              disabled={disabled}
              onChange={(v) => set('gutter', v)}
              options={[
                { value: 'page', label: 'Page' },
                { value: 'none', label: 'None' },
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
              ]}
            />
          ) : null}
          <Segmented
            label="Padding (space inside)"
            help={hasBand || framed ? undefined : 'Auto: none without a background or border.'}
            value={design.padding}
            disabled={disabled}
            onChange={(v) => set('padding', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'sm', label: 'S' },
              { value: 'md', label: 'Auto' },
              { value: 'lg', label: 'L' },
              { value: 'xl', label: 'XL' },
            ]}
          />
          <Segmented
            label="Margin above"
            value={design.spaceAbove}
            disabled={disabled}
            onChange={(v) => set('spaceAbove', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'sm', label: 'Small' },
              { value: 'md', label: 'Normal' },
              { value: 'lg', label: 'Large' },
            ]}
          />
          <Segmented
            label="Margin below"
            value={design.spacing}
            disabled={disabled}
            onChange={(v) => set('spacing', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'sm', label: 'Small' },
              { value: 'md', label: 'Normal' },
              { value: 'lg', label: 'Large' },
            ]}
          />

          <GroupTitle>Border &amp; corners</GroupTitle>
          <Segmented
            label="Border"
            value={design.border}
            disabled={disabled}
            onChange={(v) => set('border', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'top', label: 'Top' },
              { value: 'bottom', label: 'Bottom' },
              { value: 'both', label: 'Both' },
              { value: 'box', label: 'Box' },
            ]}
          />
          {design.border !== 'none' ? (
            <>
              <Segmented
                label="Border thickness"
                value={design.borderWidth}
                disabled={disabled}
                onChange={(v) => set('borderWidth', v)}
                options={[
                  { value: '1', label: 'Thin' },
                  { value: '2', label: 'Medium' },
                  { value: '4', label: 'Thick' },
                ]}
              />
              <ColorRow
                label="Border color"
                value={design.borderColor}
                fallback="#d4d4d8"
                emptyLabel="Soft line"
                disabled={disabled}
                onChange={(v) => set('borderColor', v)}
              />
            </>
          ) : null}
          {design.width !== 'full' ? (
            <Segmented
              label="Corners"
              value={design.radius}
              disabled={disabled}
              onChange={(v) => set('radius', v)}
              options={[
                { value: 'auto', label: 'Theme' },
                { value: 'none', label: 'Square' },
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
                { value: 'xl', label: 'XL' },
              ]}
            />
          ) : null}
          <Segmented
            label="Shadow"
            value={design.shadow}
            disabled={disabled}
            onChange={(v) => set('shadow', v)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'sm', label: 'Soft' },
              { value: 'lg', label: 'Deep' },
            ]}
          />

          <GroupTitle>Visibility</GroupTitle>
          <Segmented
            label="Show on"
            value={design.hideOn}
            disabled={disabled}
            onChange={(v) => set('hideOn', v)}
            options={[
              { value: 'none', label: 'All screens' },
              { value: 'desktop', label: 'Phones only' },
              { value: 'mobile', label: 'Computers only' },
            ]}
          />
          {onApplyAll ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApplyAll(design)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800"
            >
              <Icon name="layers" className="h-3.5 w-3.5" />
              Use this style for every section
            </button>
          ) : null}
          {changed ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(DEFAULT_SECTION_DESIGN)}
              className="text-xs font-medium text-slate-500 hover:text-red-600"
            >
              Reset style
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function GroupTitle({ children, first }: { children: ReactNode; first?: boolean }) {
  return (
    <p
      className={`text-[11px] font-semibold tracking-wider text-slate-400 uppercase ${
        first ? '' : 'border-t border-slate-100 pt-4'
      }`}
    >
      {children}
    </p>
  );
}

function ColorRow({
  label,
  value,
  fallback,
  emptyLabel = 'not set',
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  fallback: string;
  emptyLabel?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="color"
        value={value || fallback}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
      />
      <label htmlFor={id} className="flex-1 text-xs text-slate-600">
        {label} <span className="font-mono text-slate-500">{value || emptyLabel}</span>
      </label>
      {value ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange('')}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}

function Segmented<V extends string>({
  label,
  help,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  help?: string;
  value: V;
  options: { value: V; label: string }[];
  disabled: boolean;
  onChange: (value: V) => void;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-md px-1.5 py-1.5 text-xs font-medium transition ${
              value === o.value
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {help ? <p className="mt-1 text-[11px] leading-4 text-slate-500">{help}</p> : null}
    </div>
  );
}

/** ISO time ↔ the `datetime-local` input's local "YYYY-MM-DDTHH:mm". */
function toLocalInput(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
}

/** The store's collections, loaded once for every picker in the editor. */
let collectionsPromise: Promise<{ handle: string; title: string; published: boolean }[]> | null =
  null;

function CollectionSelect({
  id,
  value,
  disabled,
  onChange,
  emptyLabel = 'Newest products',
}: {
  id: string;
  emptyLabel?: string;
  value: string;
  disabled: boolean;
  onChange: (handle: string) => void;
}) {
  const { storeId } = useParams<{ storeId: string }>();
  const [list, setList] = useState<{ handle: string; title: string; published: boolean }[] | null>(
    null,
  );
  useEffect(() => {
    collectionsPromise ??= listCollectionsAction(storeId);
    let live = true;
    void collectionsPromise.then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, [storeId]);
  return (
    <select
      id={id}
      className={control}
      value={value}
      disabled={disabled || list === null}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{emptyLabel}</option>
      {(list ?? []).map((c) => (
        <option key={c.handle} value={c.handle}>
          {c.title}
          {c.published ? '' : ' (hidden)'}
        </option>
      ))}
      {list && value && !list.some((c) => c.handle === value) ? (
        <option value={value}>{value} (not found)</option>
      ) : null}
    </select>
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
  const [openedAt] = useState(() => Date.now());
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

  if (field.kind === 'datetime') {
    const text = String(value ?? '');
    return (
      <div>
        {label}
        <input
          id={id}
          type="datetime-local"
          className={control}
          value={toLocalInput(text)}
          disabled={disabled}
          onChange={(e) => {
            const t = Date.parse(e.target.value);
            onChange(Number.isNaN(t) ? '' : new Date(t).toISOString());
          }}
        />
        {text && Date.parse(text) < openedAt ? (
          <p className="mt-1 text-xs text-amber-700">This time has passed.</p>
        ) : field.help ? (
          <p className="mt-1 text-xs text-slate-500">{field.help}</p>
        ) : null}
      </div>
    );
  }

  if (field.kind === 'collection') {
    return (
      <div>
        {label}
        <CollectionSelect
          id={id}
          value={String(value ?? '')}
          disabled={disabled}
          onChange={onChange}
        />
        {field.help ? <p className="mt-1 text-xs text-slate-500">{field.help}</p> : null}
      </div>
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
        {field.help ? <p className="mb-2 text-[11px] text-slate-500">{field.help}</p> : null}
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
                    field={f}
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
  field,
  value,
  disabled,
  onChange,
}: {
  field: ItemField;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  if (field.kind === 'image') {
    return (
      <ImageField
        id={id}
        label={field.label}
        value={value}
        square={false}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }
  if (field.kind === 'collection') {
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-[11px] font-medium text-slate-500">
          {field.label}
        </label>
        <CollectionSelect
          id={id}
          value={value}
          disabled={disabled}
          emptyLabel={field.emptyLabel}
          onChange={onChange}
        />
      </div>
    );
  }
  const check = field.kind === 'link' ? blockLink : field.kind === 'video' ? anyVideoLink : null;
  const problem = check ? check.safeParse(value).error?.issues[0]?.message : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium text-slate-500">
        {field.label}
      </label>
      {field.kind === 'textarea' ? (
        <textarea
          id={id}
          rows={3}
          maxLength={field.max}
          className={control}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={field.kind === 'text' ? 'text' : 'url'}
          inputMode={field.kind === 'text' ? undefined : 'url'}
          maxLength={'max' in field ? field.max : 300}
          className={control}
          value={value}
          placeholder={
            field.kind === 'link'
              ? '/collections/all'
              : field.kind === 'video'
                ? 'https://www.youtube.com/watch?v=…'
                : undefined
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
      ) : null}
    </div>
  );
}
