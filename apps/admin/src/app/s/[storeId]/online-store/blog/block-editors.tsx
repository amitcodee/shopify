'use client';

import { type BlogBlock, type BlogBlockType, youtubeId } from '@repo/contracts';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { inputClass } from '@/components/ui';
import { type ProductPick, searchBlogProductsAction, uploadBlogImageAction } from './actions';

export const BLOCK_MENU: {
  type: BlogBlockType;
  label: string;
  hint: string;
  icon: IconName;
  group: 'Write' | 'Answer engines' | 'Media' | 'Shop';
}[] = [
  {
    type: 'paragraph',
    label: 'Paragraph',
    hint: 'Plain text with bold, italic and links',
    icon: 'pencil',
    group: 'Write',
  },
  {
    type: 'heading',
    label: 'Heading',
    hint: 'A section title; builds the table of contents',
    icon: 'menu',
    group: 'Write',
  },
  {
    type: 'list',
    label: 'List',
    hint: 'Bullets or numbered steps',
    icon: 'layers',
    group: 'Write',
  },
  {
    type: 'quote',
    label: 'Quote',
    hint: 'A pull quote or testimonial',
    icon: 'inbox',
    group: 'Write',
  },
  {
    type: 'callout',
    label: 'Callout',
    hint: 'A tip, note or warning box',
    icon: 'info',
    group: 'Write',
  },
  {
    type: 'divider',
    label: 'Divider',
    hint: 'A line between sections',
    icon: 'sidebar',
    group: 'Write',
  },
  {
    type: 'takeaways',
    label: 'Key takeaways',
    hint: 'A short summary AI overviews can quote',
    icon: 'sparkles',
    group: 'Answer engines',
  },
  {
    type: 'faq',
    label: 'FAQ',
    hint: 'Questions and answers, marked up for Google and AI',
    icon: 'help',
    group: 'Answer engines',
  },
  {
    type: 'table',
    label: 'Comparison table',
    hint: 'Rows and columns; great for “X vs Y”',
    icon: 'chart',
    group: 'Answer engines',
  },
  {
    type: 'image',
    label: 'Image',
    hint: 'Upload a picture with alt text and caption',
    icon: 'image',
    group: 'Media',
  },
  {
    type: 'video',
    label: 'YouTube video',
    hint: 'Embed a video by its link',
    icon: 'desktop',
    group: 'Media',
  },
  {
    type: 'product',
    label: 'Product',
    hint: 'A shoppable card for one of your products',
    icon: 'products',
    group: 'Shop',
  },
  {
    type: 'button',
    label: 'Button',
    hint: 'A call to action linking anywhere',
    icon: 'link',
    group: 'Shop',
  },
];

export const blockLabel = (type: BlogBlockType) =>
  BLOCK_MENU.find((b) => b.type === type)?.label ?? type;

const field = `${inputClass} w-full`;

/** A textarea that grows with its content. */
export function AutoTextarea({
  value,
  onChange,
  className,
  textareaRef,
  ...rest
}: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
  value: string;
  onChange: (value: string) => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const own = useRef<HTMLTextAreaElement>(null);
  const ref = textareaRef ?? own;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value, ref]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`resize-none overflow-hidden ${className ?? ''}`}
      {...rest}
    />
  );
}

/**
 * Text with the tiny inline syntax: a toolbar wraps the selection in **bold**, *italic* or
 * [a link](url). Ctrl/Cmd+B and +I work too.
 */
export function InlineText({
  value,
  onChange,
  placeholder,
  className,
  disabled,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [linking, setLinking] = useState<{ start: number; end: number } | null>(null);
  const [url, setUrl] = useState('');

  function wrap(before: string, after: string) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e) || 'text';
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  }

  function applyLink() {
    if (!linking) return;
    const href = url.trim();
    const ok = /^\/(?!\/)\S*$/.test(href) || /^https:\/\/\S+\.\S+$/i.test(href);
    if (!ok) return;
    const label = value.slice(linking.start, linking.end) || 'link';
    onChange(`${value.slice(0, linking.start)}[${label}](${href})${value.slice(linking.end)}`);
    setLinking(null);
    setUrl('');
    requestAnimationFrame(() => ref.current?.focus());
  }

  const tool =
    'rounded p-1.5 text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 disabled:opacity-40';

  return (
    <div className="group/inline relative">
      {!disabled ? (
        <div className="pointer-events-none absolute -top-3 right-2 z-10 flex gap-0.5 rounded-lg border border-slate-200 bg-white px-1 opacity-0 shadow-sm transition group-focus-within/inline:pointer-events-auto group-focus-within/inline:opacity-100">
          <button
            type="button"
            className={`${tool} font-bold`}
            aria-label="Bold"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => wrap('**', '**')}
          >
            <span className="block w-4 text-center text-sm leading-4">B</span>
          </button>
          <button
            type="button"
            className={`${tool} italic`}
            aria-label="Italic"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => wrap('*', '*')}
          >
            <span className="block w-4 text-center font-serif text-sm leading-4">I</span>
          </button>
          <button
            type="button"
            className={tool}
            aria-label="Link"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const el = ref.current;
              if (el) setLinking({ start: el.selectionStart, end: el.selectionEnd });
            }}
          >
            <Icon name="link" className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      <AutoTextarea
        textareaRef={ref}
        aria-label={label}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        onKeyDown={(e) => {
          if (!(e.metaKey || e.ctrlKey)) return;
          if (e.key === 'b') {
            e.preventDefault();
            wrap('**', '**');
          } else if (e.key === 'i') {
            e.preventDefault();
            wrap('*', '*');
          }
        }}
        className={className ?? `${field} leading-7`}
      />
      {linking ? (
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/60 p-2">
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
              if (e.key === 'Escape') setLinking(null);
            }}
            placeholder="/products/linen-shirt or https://…"
            className={`${inputClass} flex-1 py-1.5`}
            aria-label="Link address"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Add link
          </button>
          <button
            type="button"
            onClick={() => setLinking(null)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-white"
            aria-label="Cancel"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Uploads one image and reports its link. Shows a preview with replace/remove. */
export function ImageUpload({
  storeId,
  url,
  onChange,
  disabled,
  tall,
  label = 'Upload image',
}: {
  storeId: string;
  url: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  tall?: boolean;
  label?: string;
}) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    const form = new FormData();
    form.set('file', file);
    const result = await uploadBlogImageAction(storeId, form);
    setBusy(false);
    if (result.ok) onChange(result.data.url);
    else setError(result.error);
  }

  return (
    <div>
      {url ? (
        <div className="group/img relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          {/* eslint-disable-next-line @next/next/no-img-element -- uploaded media */}
          <img
            src={url}
            alt=""
            className={`w-full object-cover ${tall ? 'aspect-[16/9]' : 'max-h-96'}`}
          />
          {!disabled ? (
            <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 transition group-hover/img:opacity-100 focus-within:opacity-100">
              <label
                htmlFor={inputId}
                className="cursor-pointer rounded-md bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-white"
              >
                Replace
              </label>
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded-md bg-white/95 px-2.5 py-1.5 text-xs font-medium text-red-600 shadow-sm hover:bg-white"
              >
                Remove
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (!disabled) void upload(e.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition ${
            tall ? 'aspect-[16/6] min-h-36' : 'py-10'
          } ${over ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50'}`}
        >
          <Icon name={busy ? 'clock' : 'upload'} className="h-6 w-6 text-slate-400" />
          <span className="text-sm font-medium text-slate-700">{busy ? 'Uploading…' : label}</span>
          <span className="text-xs text-slate-500">
            Drop a JPEG, PNG, WebP or AVIF here, up to 20 MB
          </span>
        </label>
      )}
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="sr-only"
        disabled={disabled || busy}
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

function ItemsEditor({
  items,
  onChange,
  disabled,
  placeholder,
  numbered,
  max,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  disabled?: boolean;
  placeholder: string;
  numbered?: boolean;
  max: number;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2 w-5 shrink-0 text-right text-sm text-slate-400">
            {numbered ? `${i + 1}.` : '•'}
          </span>
          <div className="flex-1">
            <InlineText
              label={`Item ${i + 1}`}
              value={item}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))}
            />
          </div>
          {!disabled ? (
            <button
              type="button"
              aria-label={`Remove item ${i + 1}`}
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="mt-1.5 rounded-md p-1.5 text-slate-400 hover:bg-slate-900/5 hover:text-red-600"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ))}
      {!disabled && items.length < max ? (
        <button
          type="button"
          onClick={() => onChange([...items, ''])}
          className="ml-7 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          <Icon name="plus" className="h-4 w-4" /> Add item
        </button>
      ) : null}
    </div>
  );
}

function ProductPicker({
  storeId,
  handle,
  onChange,
  disabled,
}: {
  storeId: string;
  handle: string;
  onChange: (handle: string) => void;
  disabled?: boolean;
}) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<ProductPick[]>([]);
  const [picked, setPicked] = useState<ProductPick | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      const result = await searchBlogProductsAction(storeId, q);
      if (!live) return;
      if (result.ok) {
        setResults(result.data);
        setError(null);
        if (handle && !picked) {
          const match = result.data.find((p) => p.handle === handle);
          if (match) setPicked(match);
        }
      } else setError(result.error);
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, storeId, handle, picked]);

  if (handle) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
        {picked?.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- catalog thumbnail
          <img src={picked.image} alt="" className="h-12 w-12 rounded-md object-cover" />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-md bg-slate-100">
            <Icon name="products" className="h-5 w-5 text-slate-400" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{picked?.title ?? handle}</p>
          <p className="truncate text-xs text-slate-500">/products/{handle}</p>
        </div>
        {!disabled ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setPicked(null);
            }}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Change
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search your active products"
        className={field}
        disabled={disabled}
        aria-label="Search products"
      />
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {results.length ? (
        <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          {results.map((p) => (
            <li key={p.handle}>
              <button
                type="button"
                onClick={() => {
                  setPicked(p);
                  onChange(p.handle);
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50"
              >
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- catalog thumbnail
                  <img src={p.image} alt="" className="h-9 w-9 rounded object-cover" />
                ) : (
                  <span className="h-9 w-9 rounded bg-slate-100" />
                )}
                <span className="truncate text-sm text-slate-800">{p.title}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : q ? (
        <p className="mt-2 text-sm text-slate-500">No active products match.</p>
      ) : null}
    </div>
  );
}

/** The fields of one block. */
export function BlockFields({
  block,
  onChange,
  storeId,
  disabled,
}: {
  block: BlogBlock;
  onChange: (next: BlogBlock) => void;
  storeId: string;
  disabled?: boolean;
}) {
  const set = <B extends BlogBlock>(patch: Partial<B>) =>
    onChange({ ...block, ...patch } as BlogBlock);

  switch (block.type) {
    case 'paragraph':
      return (
        <InlineText
          label="Paragraph"
          value={block.text}
          disabled={disabled}
          onChange={(text) => set({ text })}
          placeholder="Write something… Select text to make it bold, italic or a link."
          className="block w-full border-0 bg-transparent p-0 text-[15px] leading-7 text-slate-800 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
        />
      );
    case 'heading':
      return (
        <div className="flex items-start gap-3">
          <select
            aria-label="Heading level"
            value={block.level}
            disabled={disabled}
            onChange={(e) => set({ level: Number(e.target.value) as 2 | 3 })}
            className={`${inputClass} w-20 shrink-0 py-1.5`}
          >
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <AutoTextarea
            aria-label="Heading"
            value={block.text}
            disabled={disabled}
            onChange={(text) => set({ text: text.replace(/\n/g, ' ') })}
            placeholder={
              block.level === 2 ? 'Section heading (a question works well)' : 'Sub-heading'
            }
            className={`block w-full border-0 bg-transparent p-0 font-semibold text-slate-900 placeholder:text-slate-300 focus:ring-0 focus:outline-none ${
              block.level === 2 ? 'text-xl leading-8' : 'text-lg leading-7'
            }`}
          />
        </div>
      );
    case 'list':
      return (
        <div className="space-y-3">
          <div className="flex gap-1 text-xs">
            {(['bullet', 'number'] as const).map((s) => (
              <button
                key={s}
                type="button"
                disabled={disabled}
                onClick={() => set({ style: s })}
                className={`rounded-md px-2.5 py-1 font-medium ${block.style === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {s === 'bullet' ? 'Bullets' : 'Numbered'}
              </button>
            ))}
          </div>
          <ItemsEditor
            items={block.items}
            max={50}
            numbered={block.style === 'number'}
            disabled={disabled}
            placeholder="List item"
            onChange={(items) => set({ items })}
          />
        </div>
      );
    case 'takeaways':
      return (
        <div className="space-y-3">
          <input
            aria-label="Box title"
            value={block.title}
            disabled={disabled}
            onChange={(e) => set({ title: e.target.value })}
            className={`${field} font-medium`}
          />
          <ItemsEditor
            items={block.items}
            max={10}
            disabled={disabled}
            placeholder="One clear, self-contained point"
            onChange={(items) => set({ items })}
          />
          <p className="text-xs text-slate-500">
            Keep each point to one sentence that makes sense on its own. Assistants often quote
            these word for word.
          </p>
        </div>
      );
    case 'quote':
      return (
        <div className="space-y-2 border-l-2 border-slate-300 pl-4">
          <InlineText
            label="Quote"
            value={block.text}
            disabled={disabled}
            onChange={(text) => set({ text })}
            placeholder="The quote"
          />
          <input
            aria-label="Who said it"
            value={block.cite}
            disabled={disabled}
            onChange={(e) => set({ cite: e.target.value })}
            placeholder="Who said it (optional)"
            className={field}
          />
        </div>
      );
    case 'callout':
      return (
        <div className="space-y-2">
          <div className="flex gap-1 text-xs">
            {(['tip', 'note', 'warning'] as const).map((t) => (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => set({ tone: t })}
                className={`rounded-md px-2.5 py-1 font-medium capitalize ${block.tone === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <InlineText
            label="Callout text"
            value={block.text}
            disabled={disabled}
            onChange={(text) => set({ text })}
            placeholder="A helpful tip for the reader"
          />
        </div>
      );
    case 'image':
      return (
        <div className="space-y-3">
          <ImageUpload
            storeId={storeId}
            url={block.url}
            disabled={disabled}
            onChange={(url) => set({ url })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Alt text <span className="font-normal text-slate-400">(describe the picture)</span>
              </span>
              <input
                value={block.alt}
                disabled={disabled}
                onChange={(e) => set({ alt: e.target.value })}
                className={`${field} ${block.url && !block.alt ? 'border-amber-300' : ''}`}
                maxLength={200}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Caption</span>
              <input
                value={block.caption}
                disabled={disabled}
                onChange={(e) => set({ caption: e.target.value })}
                className={field}
                maxLength={300}
              />
            </label>
          </div>
        </div>
      );
    case 'faq':
      return (
        <div className="space-y-3">
          {block.items.map((item, i) => (
            <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <div className="flex items-start gap-2">
                <span className="mt-2 text-sm font-semibold text-slate-400">Q</span>
                <input
                  aria-label={`Question ${i + 1}`}
                  value={item.question}
                  disabled={disabled}
                  onChange={(e) =>
                    set({
                      items: block.items.map((x, j) =>
                        j === i ? { ...x, question: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="A question your customers actually ask"
                  className={`${field} font-medium`}
                />
                {!disabled ? (
                  <button
                    type="button"
                    aria-label={`Remove question ${i + 1}`}
                    onClick={() => set({ items: block.items.filter((_, j) => j !== i) })}
                    className="mt-1.5 rounded-md p-1.5 text-slate-400 hover:bg-slate-900/5 hover:text-red-600"
                  >
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <div className="mt-2 flex items-start gap-2">
                <span className="mt-2 text-sm font-semibold text-slate-400">A</span>
                <div className="flex-1">
                  <InlineText
                    label={`Answer ${i + 1}`}
                    value={item.answer}
                    disabled={disabled}
                    onChange={(answer) =>
                      set({ items: block.items.map((x, j) => (j === i ? { ...x, answer } : x)) })
                    }
                    placeholder="Answer in 2–4 sentences, starting with the direct answer"
                  />
                </div>
              </div>
            </div>
          ))}
          {!disabled && block.items.length < 30 ? (
            <button
              type="button"
              onClick={() => set({ items: [...block.items, { question: '', answer: '' }] })}
              className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              <Icon name="plus" className="h-4 w-4" /> Add question
            </button>
          ) : null}
        </div>
      );
    case 'table': {
      const cols = Math.max(1, ...block.rows.map((r) => r.length));
      const setCell = (ri: number, ci: number, v: string) =>
        set({
          rows: block.rows.map((r, i) =>
            i === ri ? Array.from({ length: cols }, (_, j) => (j === ci ? v : (r[j] ?? ''))) : r,
          ),
        });
      return (
        <div className="space-y-2">
          <input
            aria-label="Table caption"
            value={block.caption}
            disabled={disabled}
            onChange={(e) => set({ caption: e.target.value })}
            placeholder="Caption (optional)"
            className={field}
          />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <tbody>
                {block.rows.map((r, ri) => (
                  <tr key={ri}>
                    {Array.from({ length: cols }, (_, ci) => (
                      <td key={ci} className="border border-slate-200 p-0">
                        <input
                          aria-label={`Row ${ri + 1}, column ${ci + 1}`}
                          value={r[ci] ?? ''}
                          disabled={disabled}
                          onChange={(e) => setCell(ri, ci, e.target.value)}
                          placeholder={ri === 0 ? 'Heading' : ''}
                          className={`w-full min-w-28 border-0 bg-transparent px-2.5 py-2 text-sm focus:bg-indigo-50/50 focus:ring-0 focus:outline-none ${ri === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!disabled ? (
            <div className="flex flex-wrap gap-3 text-sm">
              <button
                type="button"
                disabled={block.rows.length >= 40}
                onClick={() => set({ rows: [...block.rows, Array(cols).fill('')] })}
                className="font-medium text-indigo-600 hover:text-indigo-500 disabled:opacity-40"
              >
                + Row
              </button>
              <button
                type="button"
                disabled={cols >= 8}
                onClick={() =>
                  set({
                    rows: block.rows.map((r) => [
                      ...Array.from({ length: cols }, (_, j) => r[j] ?? ''),
                      '',
                    ]),
                  })
                }
                className="font-medium text-indigo-600 hover:text-indigo-500 disabled:opacity-40"
              >
                + Column
              </button>
              <button
                type="button"
                disabled={block.rows.length <= 1}
                onClick={() => set({ rows: block.rows.slice(0, -1) })}
                className="font-medium text-slate-500 hover:text-red-600 disabled:opacity-40"
              >
                − Row
              </button>
              <button
                type="button"
                disabled={cols <= 1}
                onClick={() => set({ rows: block.rows.map((r) => r.slice(0, cols - 1)) })}
                className="font-medium text-slate-500 hover:text-red-600 disabled:opacity-40"
              >
                − Column
              </button>
            </div>
          ) : null}
        </div>
      );
    }
    case 'product':
      return (
        <ProductPicker
          storeId={storeId}
          handle={block.handle}
          disabled={disabled}
          onChange={(handle) => set({ handle })}
        />
      );
    case 'video': {
      const vid = youtubeId(block.url);
      return (
        <div className="space-y-2">
          <input
            aria-label="YouTube link"
            value={block.url}
            disabled={disabled}
            onChange={(e) => set({ url: e.target.value })}
            placeholder="https://youtu.be/…"
            className={`${field} ${block.url && !vid ? 'border-red-300' : ''}`}
          />
          <input
            aria-label="Video title"
            value={block.title}
            disabled={disabled}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="What the video shows (helps search and screen readers)"
            className={field}
          />
          {vid ? (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail
            <img
              src={`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`}
              alt=""
              className="aspect-video w-full max-w-sm rounded-lg object-cover"
            />
          ) : block.url ? (
            <p className="text-sm text-red-600">That does not look like a YouTube link.</p>
          ) : null}
        </div>
      );
    }
    case 'button':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            aria-label="Button label"
            value={block.label}
            disabled={disabled}
            onChange={(e) => set({ label: e.target.value })}
            placeholder="Shop the collection"
            className={field}
            maxLength={80}
          />
          <input
            aria-label="Button link"
            value={block.link}
            disabled={disabled}
            onChange={(e) => set({ link: e.target.value })}
            placeholder="/collections/summer or https://…"
            className={field}
          />
        </div>
      );
    case 'divider':
      return <hr className="my-2 border-slate-300" />;
    default:
      return null;
  }
}
