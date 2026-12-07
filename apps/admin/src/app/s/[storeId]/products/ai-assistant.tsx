'use client';

import type { AiProductAction, AiProductSuggestion } from '@repo/contracts';
import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { buttonClass, inputClass } from '@/components/ui';
import { aiProductAction } from '../ai/actions';

export interface AiProductFields {
  title: string;
  description: string;
  productType: string;
  vendor: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
}

type TextField = Exclude<keyof AiProductFields, 'tags'>;

const ACTIONS: { id: AiProductAction; label: string; icon: IconName; hint: string }[] = [
  {
    id: 'write',
    label: 'Write description',
    icon: 'sparkles',
    hint: 'From the title, your notes and photos',
  },
  { id: 'grammar', label: 'Fix grammar', icon: 'check', hint: 'Spelling, grammar and clarity' },
  { id: 'seo', label: 'SEO text', icon: 'search', hint: 'Search title and meta description' },
  { id: 'tags', label: 'Suggest tags', icon: 'discounts', hint: 'Type, vendor and tags' },
  {
    id: 'fromLink',
    label: 'Fill from a link',
    icon: 'link',
    hint: 'Summary, price and photos from a product page',
  },
];

const LABELS: Record<TextField, string> = {
  title: 'Title',
  description: 'Description',
  productType: 'Product type',
  vendor: 'Vendor',
  seoTitle: 'SEO title',
  seoDescription: 'SEO description',
};

/**
 * AI writing help in the product editor (AI insights app, on the store's own model). The
 * assistant only suggests: each value is applied by the merchant and saved with the product.
 */
export function AiProductAssistant({
  storeId,
  fields,
  currency,
  onApply,
  onApplyTags,
  onApplyPrice,
  onAddImages,
}: {
  storeId: string;
  fields: AiProductFields;
  currency: string;
  onApply: (field: TextField, value: string) => void;
  onApplyTags: (tags: string[]) => void;
  /** Absent when the product has variants (the price is then set per variant). */
  onApplyPrice?: (minor: number) => void;
  /** Adds the chosen photos (imports them now, or after a new product is saved). */
  onAddImages: (images: { url: string; thumbnail: string | null }[]) => Promise<string | null>;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<AiProductAction>('write');
  const [notes, setNotes] = useState('');
  const [url, setUrl] = useState('');
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiProductSuggestion | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.preview)), [photos]);

  const run = async () => {
    if (action === 'fromLink' && !/^https?:\/\/\S+$/i.test(url.trim())) {
      setError('Paste the full link to a product page (https://…).');
      return;
    }
    if (
      action !== 'fromLink' &&
      action !== 'write' &&
      !fields.title.trim() &&
      !fields.description.trim()
    ) {
      setError('Add a title or description first.');
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    const form = new FormData();
    form.set(
      'payload',
      JSON.stringify({
        action,
        product: fields,
        notes: notes.trim(),
        url: action === 'fromLink' ? url.trim() : '',
      }),
    );
    for (const p of photos) form.append('images', p.file);
    const res = await aiProductAction(storeId, form);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setResult(res.data);
    setApplied(new Set());
    setPicked(new Set(res.data.images.filter((i) => i.thumbnail).map((i) => i.url)));
  };

  const addPhotos = (files: FileList | null) => {
    const list = [...(files ?? [])].filter((f) =>
      /^image\/(png|jpe?g|webp|gif|avif)$/.test(f.type),
    );
    const big = list.find((f) => f.size > 5 * 1024 * 1024);
    if (big) {
      setError(`${big.name} is larger than 5 MB.`);
      return;
    }
    setPhotos((c) =>
      [...c, ...list.map((file) => ({ file, preview: URL.createObjectURL(file) }))].slice(0, 3),
    );
  };

  const mark = (key: string) => setApplied((s) => new Set(s).add(key));

  const textFields = result
    ? (Object.keys(LABELS) as TextField[]).filter((f) => result[f] !== null && result[f] !== '')
    : [];
  const newTags = result?.tags?.filter((t) => !fields.tags.includes(t)) ?? [];
  const suggestionCount =
    textFields.length + (newTags.length ? 1 : 0) + (result?.price != null && onApplyPrice ? 1 : 0);

  const applyAll = () => {
    if (!result) return;
    for (const f of textFields) {
      onApply(f, result[f]!);
      mark(f);
    }
    if (newTags.length) {
      onApplyTags([...fields.tags, ...newTags]);
      mark('tags');
    }
    if (result.price != null && onApplyPrice) {
      onApplyPrice(result.price);
      mark('price');
    }
  };

  const money = (minor: number) =>
    new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(
      minor /
        10 **
          (new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions()
            .maximumFractionDigits ?? 2),
    );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-3 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-violet-50 to-white px-4 py-3 text-left shadow-card transition hover:border-indigo-300"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <Icon name="sparkles" className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">AI assistant</span>
          <span className="block truncate text-xs text-slate-600">
            Write a description, fix grammar, SEO and tags, or fill this product from a link
          </span>
        </span>
        <span className="text-sm font-medium text-indigo-700 group-hover:underline">Open</span>
      </button>
    );
  }

  return (
    <section
      aria-label="AI assistant"
      className="overflow-hidden rounded-xl border border-indigo-200/80 bg-white shadow-card"
    >
      <div className="flex items-center gap-3 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 via-violet-50 to-white px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <Icon name="sparkles" className="h-4 w-4" />
        </span>
        <h2 className="flex-1 text-sm font-semibold text-slate-900">AI assistant</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close the AI assistant"
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        <div
          role="radiogroup"
          aria-label="What should the assistant do?"
          className="grid gap-2 sm:grid-cols-5"
        >
          {ACTIONS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={action === a.id}
              onClick={() => {
                setAction(a.id);
                setError(null);
              }}
              title={a.hint}
              className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left text-xs transition ${
                action === a.id
                  ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 ring-1 ring-indigo-500'
                  : 'border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Icon name={a.icon} className="h-4 w-4" />
              <span className="font-semibold">{a.label}</span>
            </button>
          ))}
        </div>
        <p className="-mt-2 text-xs text-slate-500">
          {ACTIONS.find((a) => a.id === action)?.hint}.
        </p>

        {action === 'fromLink' ? (
          <div className="space-y-1">
            <label htmlFor="ai-link" className="text-sm font-medium text-slate-700">
              Product page link
            </label>
            <input
              id="ai-link"
              type="url"
              inputMode="url"
              className={`${inputClass} w-full`}
              placeholder="https://supplier.com/products/handloom-saree"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <p className="text-xs text-slate-500">
              Use pages you have the right to use, such as your supplier’s or your own listing.
            </p>
          </div>
        ) : null}

        <div className="space-y-1">
          <label htmlFor="ai-notes" className="text-sm font-medium text-slate-700">
            Notes for the assistant <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="ai-notes"
            rows={2}
            maxLength={1500}
            className={`${inputClass} w-full`}
            placeholder="e.g. handmade in Jaipur, 100% cotton, friendly tone, write in Hindi"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {photos.map((p, i) => (
            <span key={p.preview} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
              <img
                src={p.preview}
                alt={`Photo ${i + 1} for the assistant`}
                className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-900/10"
              />
              <button
                type="button"
                onClick={() => setPhotos((c) => c.filter((_, j) => j !== i))}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-slate-900 text-white"
              >
                <Icon name="close" className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            multiple
            hidden
            onChange={(e) => {
              addPhotos(e.target.files);
              e.target.value = '';
            }}
          />
          {photos.length < 3 ? (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className={buttonClass('secondary', 'sm')}
            >
              <Icon name="image" className="-ml-0.5 h-4 w-4" />
              {photos.length ? 'Add photo' : 'Show it photos'}
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void run()}
            className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
          >
            <Icon name="sparkles" className={`h-4 w-4 ${busy ? 'animate-pulse' : ''}`} />
            {busy ? (action === 'fromLink' ? 'Reading the page…' : 'Writing…') : 'Generate'}
          </button>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
          >
            {error}
          </p>
        ) : null}

        {result ? (
          <div
            className="space-y-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-900/5"
            aria-live="polite"
          >
            {result.notes ? <p className="text-sm text-slate-700">{result.notes}</p> : null}
            {suggestionCount === 0 && result.images.length === 0 ? (
              <p className="text-sm text-slate-500">No changes suggested: it already reads well.</p>
            ) : null}
            {suggestionCount > 1 ? (
              <div className="flex justify-end">
                <button type="button" onClick={applyAll} className={buttonClass('secondary', 'sm')}>
                  Apply all
                </button>
              </div>
            ) : null}
            {textFields.map((f) => (
              <Suggestion
                key={f}
                label={LABELS[f]}
                before={fields[f]}
                done={applied.has(f)}
                onApply={() => {
                  onApply(f, result[f]!);
                  mark(f);
                }}
              >
                <p className="whitespace-pre-line">{result[f]}</p>
              </Suggestion>
            ))}
            {newTags.length ? (
              <Suggestion
                label="Tags"
                done={applied.has('tags')}
                applyLabel="Add tags"
                onApply={() => {
                  onApplyTags([...fields.tags, ...newTags]);
                  mark('tags');
                }}
              >
                <div className="flex flex-wrap gap-1.5">
                  {newTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-slate-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </Suggestion>
            ) : null}
            {result.price != null && onApplyPrice ? (
              <Suggestion
                label="Price on the page"
                done={applied.has('price')}
                applyLabel="Use price"
                onApply={() => {
                  onApplyPrice(result.price!);
                  mark('price');
                }}
              >
                <p className="font-medium">{money(result.price)}</p>
              </Suggestion>
            ) : null}
            {result.images.length ? (
              <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Photos on the page
                  </span>
                  <button
                    type="button"
                    disabled={adding || picked.size === 0 || applied.has('images')}
                    onClick={async () => {
                      setAdding(true);
                      const failure = await onAddImages(
                        result.images.filter((i) => picked.has(i.url)),
                      );
                      setAdding(false);
                      if (failure) setError(failure);
                      else mark('images');
                    }}
                    className={`${buttonClass('secondary', 'sm')} ml-auto`}
                  >
                    {applied.has('images')
                      ? 'Added'
                      : adding
                        ? 'Adding…'
                        : `Add ${picked.size} to media`}
                  </button>
                </div>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {result.images.map((img, i) => {
                    const on = picked.has(img.url);
                    return (
                      <li key={img.url}>
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`${on ? 'Skip' : 'Use'} photo ${i + 1}`}
                          title={img.url}
                          onClick={() =>
                            setPicked((s) => {
                              const next = new Set(s);
                              if (on) next.delete(img.url);
                              else next.add(img.url);
                              return next;
                            })
                          }
                          className={`relative block aspect-square w-full overflow-hidden rounded-lg ring-2 ${
                            on ? 'ring-indigo-500' : 'ring-transparent opacity-60'
                          }`}
                        >
                          {img.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element -- data: preview made by the API
                            <img
                              src={img.thumbnail}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="grid h-full w-full place-items-center bg-slate-100 text-slate-400">
                              <Icon name="image" className="h-5 w-5" />
                            </span>
                          )}
                          {on ? (
                            <span className="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-white">
                              <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
            <p className="text-xs text-slate-500">
              Check every fact before saving: AI can make mistakes. Nothing is saved until you save
              the product.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Suggestion({
  label,
  before,
  done,
  applyLabel = 'Apply',
  onApply,
  children,
}: {
  label: string;
  before?: string;
  done: boolean;
  applyLabel?: string;
  onApply: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {label}
        </span>
        {before ? (
          <span className="text-xs text-slate-400">(replaces the current text)</span>
        ) : null}
        <button
          type="button"
          disabled={done}
          onClick={onApply}
          className={`${buttonClass(done ? 'ghost' : 'secondary', 'sm')} ml-auto`}
        >
          {done ? (
            <>
              <Icon name="check" className="-ml-0.5 h-4 w-4 text-green-600" /> Applied
            </>
          ) : (
            applyLabel
          )}
        </button>
      </div>
      <div className="max-h-64 overflow-y-auto text-sm leading-6 text-slate-800">{children}</div>
    </div>
  );
}
