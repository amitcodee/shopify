'use client';

import { type Collection, slugify } from '@repo/contracts';
import { type ReactNode, useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { Dialog } from '@/components/dialog';
import { Icon } from '@/components/icons';
import { Alert, Badge, buttonClass, Card, inputClass } from '@/components/ui';
import type { FormState } from '@/lib/form';
import { toast } from '@/lib/toast';
import type { CollectionActionResult, CollectionProductPick } from './actions';

const IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_PRODUCTS = 500;
const FORM_ID = 'collection-form';

const input = `${inputClass} w-full py-2`;
const label = 'block text-[13px] font-medium text-slate-800';
const hint = 'text-xs leading-5 text-slate-500';

function statusTone(status: string) {
  return status === 'ACTIVE' ? 'green' : status === 'DRAFT' ? 'yellow' : 'gray';
}

function Count({ value, max, ideal }: { value: string; max: number; ideal: number }) {
  const n = value.length;
  return (
    <span className={`text-xs tabular-nums ${n > ideal ? 'text-amber-700' : 'text-slate-400'}`}>
      {n} / {max}
      {n > ideal ? ' · may be cut off in search results' : ''}
    </span>
  );
}

/**
 * One page for a collection: details, cover image, products (picked by hand, in order, or
 * filled by a tag rule), visibility and the search engine listing. Saved in one go.
 */
export function CollectionEditor({
  collection,
  canWrite,
  storeUrl,
  action,
  setImage,
  removeImage,
  searchProducts,
  tagSuggestions = [],
  aside,
}: {
  collection: Collection | null;
  canWrite: boolean;
  /** Storefront origin, for the listing preview and "View" link. */
  storeUrl: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  setImage?: (formData: FormData) => Promise<CollectionActionResult>;
  removeImage?: () => Promise<CollectionActionResult>;
  searchProducts: (query: string) => Promise<CollectionProductPick[]>;
  tagSuggestions?: string[];
  aside?: ReactNode;
}) {
  const [state, formAction, saving] = useActionState(action, undefined);
  useEffect(() => {
    if (state?.success) toast(state.success);
  }, [state]);

  const [title, setTitle] = useState(collection?.title ?? '');
  const [description, setDescription] = useState(collection?.description ?? '');
  const [handle, setHandle] = useState(collection?.handle ?? '');
  const [type, setType] = useState<'manual' | 'automated'>(
    collection?.ruleTag ? 'automated' : 'manual',
  );
  const [ruleTag, setRuleTag] = useState(collection?.ruleTag ?? '');
  const [published, setPublished] = useState(collection?.published ?? true);
  const [seoTitle, setSeoTitle] = useState(collection?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(collection?.seoDescription ?? '');
  const [imageAlt, setImageAlt] = useState(collection?.image?.alt ?? '');
  const [products, setProducts] = useState<CollectionProductPick[]>(
    collection && !collection.ruleTag ? collection.products : [],
  );
  const [productsTouched, setProductsTouched] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const path = `/collections/${handle.trim() || slugify(title) || 'my-collection'}`;
  const changeProducts = (next: CollectionProductPick[]) => {
    setProducts(next);
    setProductsTouched(true);
  };
  const move = (index: number, delta: number) => {
    const next = [...products];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    changeProducts(next);
  };
  const errors = state?.fieldErrors ?? {};
  // Products not shown in the detail response (beyond the first 250) are kept as they are.
  const hiddenMembers =
    collection && !collection.ruleTag
      ? collection.productIds.slice(collection.products.length)
      : [];

  return (
    <form id={FORM_ID} action={formAction} className="space-y-6">
      <input type="hidden" name="type" value={type} />
      <input
        type="hidden"
        name="productsTouched"
        value={productsTouched || !collection ? '1' : '0'}
      />
      {type === 'manual'
        ? [...products.map((p) => p.id), ...hiddenMembers].map((id) => (
            <input key={id} type="hidden" name="productIds" value={id} />
          ))
        : null}
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <fieldset disabled={!canWrite} className="space-y-6">
            <Card title="Details">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-title" className={label}>
                    Title
                  </label>
                  <input
                    id="c-title"
                    name="title"
                    className={input}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    maxLength={200}
                    placeholder="e.g. Summer kurtas, New arrivals, Under ₹999"
                  />
                  {errors.title ? <p className="text-xs text-red-600">{errors.title}</p> : null}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="c-description" className={label}>
                    Description
                  </label>
                  <textarea
                    id="c-description"
                    name="description"
                    className={input}
                    rows={5}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Shown at the top of the collection page."
                  />
                </div>
              </div>
            </Card>
          </fieldset>

          <CoverImageCard
            collection={collection}
            canWrite={canWrite}
            alt={imageAlt}
            onAltChange={setImageAlt}
            setImage={setImage}
            removeImage={removeImage}
          />

          <fieldset disabled={!canWrite} className="space-y-6">
            <Card
              title="Products"
              description={
                type === 'automated'
                  ? 'Active products with the tag below join automatically, newest first.'
                  : 'Pick products and put them in the order shoppers see them.'
              }
              actions={
                type === 'manual' && canWrite ? (
                  <button
                    type="button"
                    className={buttonClass('secondary', 'sm')}
                    onClick={() => setPickerOpen(true)}
                  >
                    <Icon name="plus" className="-ml-0.5 h-4 w-4" strokeWidth={2} />
                    Add products
                  </button>
                ) : null
              }
            >
              {type === 'automated' ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="c-rule" className={label}>
                      Products tagged
                    </label>
                    <input
                      id="c-rule"
                      name="ruleTag"
                      list="c-rule-tags"
                      className={input}
                      value={ruleTag}
                      onChange={(e) => setRuleTag(e.target.value.toLowerCase())}
                      maxLength={40}
                      placeholder="e.g. summer"
                    />
                    <datalist id="c-rule-tags">
                      {tagSuggestions.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                    {errors.ruleTag ? (
                      <p className="text-xs text-red-600">{errors.ruleTag}</p>
                    ) : (
                      <p className={hint}>
                        Add this tag to a product (Products → Tags) to put it here.
                      </p>
                    )}
                  </div>
                  {collection?.ruleTag ? (
                    <ProductRows
                      items={collection.products}
                      empty={`No active products are tagged “${collection.ruleTag}” yet.`}
                    />
                  ) : null}
                </div>
              ) : (
                <ProductRows
                  items={products}
                  empty="No products yet. Add some, then save."
                  onMove={canWrite ? move : undefined}
                  onRemove={
                    canWrite
                      ? (id) => changeProducts(products.filter((p) => p.id !== id))
                      : undefined
                  }
                />
              )}
              {hiddenMembers.length > 0 && type === 'manual' ? (
                <p className="mt-3 text-xs text-slate-500">
                  And {hiddenMembers.length} more product{hiddenMembers.length === 1 ? '' : 's'}{' '}
                  after these.
                </p>
              ) : null}
            </Card>

            <Card
              title="Search engine listing"
              description="How this collection can appear in Google and when its link is shared."
            >
              <div className="space-y-4">
                <div
                  aria-hidden
                  className="rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3"
                >
                  <p className="truncate text-xs text-slate-500">
                    {storeUrl.replace(/^https?:\/\//, '')}
                    {path}
                  </p>
                  <p className="mt-0.5 truncate text-[15px] text-[#1a0dab]">
                    {seoTitle.trim() || title.trim() || 'Collection title'}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-slate-600">
                    {seoDescription.trim() ||
                      description.trim().slice(0, 160) ||
                      'Add a description to show a summary here.'}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="c-handle" className={label}>
                    URL handle
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-300 bg-white shadow-xs focus-within:border-indigo-500 focus-within:ring-3 focus-within:ring-indigo-500/15">
                    <span className="pl-3 text-sm text-slate-400">/collections/</span>
                    <input
                      id="c-handle"
                      name="handle"
                      className="min-w-0 flex-1 rounded-lg border-0 bg-transparent py-2 pr-3 pl-0.5 text-sm outline-none focus:ring-0"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder={slugify(title) || 'my-collection'}
                    />
                  </div>
                  {errors.handle ? <p className="text-xs text-red-600">{errors.handle}</p> : null}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="c-seo-title" className={label}>
                    Page title
                  </label>
                  <input
                    id="c-seo-title"
                    name="seoTitle"
                    className={input}
                    value={seoTitle}
                    maxLength={70}
                    placeholder={title.trim() || 'Uses the collection title'}
                    onChange={(e) => setSeoTitle(e.target.value)}
                  />
                  <Count value={seoTitle || title} max={70} ideal={60} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="c-seo-desc" className={label}>
                    Meta description
                  </label>
                  <textarea
                    id="c-seo-desc"
                    name="seoDescription"
                    className={input}
                    rows={2}
                    value={seoDescription}
                    maxLength={320}
                    onChange={(e) => setSeoDescription(e.target.value)}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <Count value={seoDescription} max={320} ideal={160} />
                    {!seoDescription.trim() && description.trim() ? (
                      <button
                        type="button"
                        className="text-[13px] font-medium text-indigo-600 hover:text-indigo-500"
                        onClick={() =>
                          setSeoDescription(
                            description.trim().replace(/\s+/g, ' ').slice(0, 157).trimEnd() +
                              (description.trim().length > 157 ? '…' : ''),
                          )
                        }
                      >
                        Use the description
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </Card>
          </fieldset>
        </div>

        <div className="min-w-0 space-y-6">
          <fieldset disabled={!canWrite} className="space-y-6">
            <Card title="Visibility">
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="published"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300"
                />
                <span>
                  Visible on the online store
                  <span className="block text-xs leading-5 text-slate-500">
                    Hidden collections keep their products but their page shows “not found”.
                  </span>
                </span>
              </label>
              {collection ? (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {collection.published ? (
                    <a
                      href={`${storeUrl}/collections/${collection.handle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${buttonClass('secondary', 'sm')} w-full justify-center`}
                    >
                      <Icon name="eye" className="-ml-0.5 h-4 w-4 text-slate-500" />
                      View on store
                      <Icon name="arrowUpRight" className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  ) : (
                    <p className={hint}>Make it visible and save to view it on your store.</p>
                  )}
                </div>
              ) : null}
            </Card>

            <Card title="Collection type">
              <div className="space-y-2">
                {(
                  [
                    [
                      'manual',
                      'Manual',
                      'Choose each product and its position. Best for curated edits.',
                    ],
                    [
                      'automated',
                      'Automated',
                      'Products with a tag join by themselves. Best for categories.',
                    ],
                  ] as const
                ).map(([value, text, detail]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors ${
                      type === value
                        ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="type-choice"
                      checked={type === value}
                      onChange={() => setType(value)}
                      className="mt-0.5 h-4 w-4 border-slate-300"
                    />
                    <span>
                      <span className="font-medium text-slate-900">{text}</span>
                      <span className="block text-xs leading-5 text-slate-500">{detail}</span>
                    </span>
                  </label>
                ))}
              </div>
              {collection && (collection.ruleTag ? type === 'manual' : type === 'automated') ? (
                <p className="mt-3 text-xs leading-5 text-amber-700">
                  {type === 'manual'
                    ? 'After saving, add products by hand: the tag rule stops applying.'
                    : 'After saving, the products you picked are replaced by the tag rule.'}
                </p>
              ) : null}
            </Card>

            {collection ? (
              <Card title="Summary">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Products</dt>
                    <dd className="font-medium text-slate-900 tabular-nums">
                      {collection.productCount}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Cover image</dt>
                    <dd className="text-slate-900">{collection.image ? 'Yes' : 'None'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Status</dt>
                    <dd>
                      <Badge tone={collection.published ? 'green' : 'gray'}>
                        {collection.published ? 'Visible' : 'Hidden'}
                      </Badge>
                    </dd>
                  </div>
                </dl>
              </Card>
            ) : null}
          </fieldset>
          {aside}
        </div>
      </div>

      {canWrite ? (
        <div className="sticky bottom-0 z-10 -mx-1 flex items-center justify-end gap-3 rounded-xl border border-slate-200/90 bg-white/90 px-4 py-3 shadow-raised backdrop-blur">
          <p className="mr-auto hidden text-[13px] text-slate-500 sm:block">
            {productsTouched ? 'Product changes are saved with the collection.' : ' '}
          </p>
          <button type="submit" className={buttonClass('primary')} disabled={saving}>
            {saving ? 'Saving…' : collection ? 'Save collection' : 'Create collection'}
          </button>
        </div>
      ) : null}

      {pickerOpen ? (
        <ProductPicker
          selected={products}
          search={searchProducts}
          onClose={() => setPickerOpen(false)}
          onDone={(next) => {
            changeProducts(next.slice(0, MAX_PRODUCTS));
            setPickerOpen(false);
          }}
        />
      ) : null}
    </form>
  );
}

function Thumb({ url }: { url: string | null }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="h-10 w-10 shrink-0 rounded-md border border-slate-200 object-cover"
    />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-200 text-slate-300">
      <Icon name="image" className="h-4 w-4" />
    </span>
  );
}

function ProductRows({
  items,
  empty,
  onMove,
  onRemove,
}: {
  items: CollectionProductPick[];
  empty: string;
  onMove?: (index: number, delta: number) => void;
  onRemove?: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">{empty}</p>
    );
  }
  return (
    <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {items.map((p, index) => (
        <li key={p.id} className="flex items-center gap-3 px-3 py-2">
          <span className="w-5 text-right text-xs text-slate-400 tabular-nums">{index + 1}</span>
          <Thumb url={p.thumbnailUrl} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
            {p.title}
          </span>
          <Badge tone={statusTone(p.status)}>
            {p.status.charAt(0) + p.status.slice(1).toLowerCase()}
          </Badge>
          {onMove ? (
            <span className="flex gap-0.5">
              <button
                type="button"
                aria-label={`Move ${p.title} up`}
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
              >
                <Icon name="arrowUp" className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Move ${p.title} down`}
                disabled={index === items.length - 1}
                onClick={() => onMove(index, 1)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
              >
                <Icon name="arrowDown" className="h-4 w-4" />
              </button>
            </span>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              aria-label={`Remove ${p.title}`}
              onClick={() => onRemove(p.id)}
              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ProductPicker({
  selected,
  search,
  onClose,
  onDone,
}: {
  selected: CollectionProductPick[];
  search: (query: string) => Promise<CollectionProductPick[]>;
  onClose: () => void;
  onDone: (next: CollectionProductPick[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CollectionProductPick[] | null>(null);
  const [picked, setPicked] = useState<CollectionProductPick[]>(selected);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        try {
          setResults(await search(query));
          setError(null);
        } catch {
          setError('Products could not be loaded. Try again.');
        }
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, search]);

  const pickedIds = new Set(picked.map((p) => p.id));
  const toggle = (p: CollectionProductPick) =>
    setPicked((prev) => (pickedIds.has(p.id) ? prev.filter((x) => x.id !== p.id) : [...prev, p]));

  return (
    <Dialog
      title="Add products"
      description="Search your catalog. New picks go to the end of the list."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[13px] text-slate-500">{picked.length} selected</span>
          <button type="button" className={buttonClass('secondary')} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={buttonClass('primary')} onClick={() => onDone(picked)}>
            Done
          </button>
        </>
      }
    >
      <input
        autoFocus
        aria-label="Search products"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // The picker sits inside the collection form: Enter must not save it.
          if (e.key === 'Enter') e.preventDefault();
        }}
        placeholder="Search by title, vendor, SKU or tag"
        className={`${inputClass} w-full py-2`}
      />
      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
      <ul
        className={`mt-3 max-h-[50vh] divide-y divide-slate-100 overflow-auto ${pending ? 'opacity-60' : ''}`}
      >
        {(results ?? []).map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 px-1 py-2 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={pickedIds.has(p.id)}
                onChange={() => toggle(p)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <Thumb url={p.thumbnailUrl} />
              <span className="min-w-0 flex-1 truncate text-sm text-slate-900">{p.title}</span>
              <Badge tone={statusTone(p.status)}>
                {p.status.charAt(0) + p.status.slice(1).toLowerCase()}
              </Badge>
            </label>
          </li>
        ))}
        {results && results.length === 0 ? (
          <li className="px-1 py-6 text-center text-sm text-slate-500">No products match.</li>
        ) : null}
        {!results ? (
          <li className="px-1 py-6 text-center text-sm text-slate-500">Loading…</li>
        ) : null}
      </ul>
    </Dialog>
  );
}

/**
 * Cover image. Saved collections upload and remove it right away; a new collection sends the
 * chosen file with the create form.
 */
function CoverImageCard({
  collection,
  canWrite,
  alt,
  onAltChange,
  setImage,
  removeImage,
}: {
  collection: Collection | null;
  canWrite: boolean;
  alt: string;
  onAltChange: (alt: string) => void;
  setImage?: (formData: FormData) => Promise<CollectionActionResult>;
  removeImage?: () => Promise<CollectionActionResult>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dropActive, setDropActive] = useState(false);
  const saved = collection?.image ?? null;
  const live = Boolean(collection && setImage);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function choose(file: File | undefined) {
    if (!file) return;
    if (!IMAGE_ACCEPT.includes(file.type)) {
      setError('Use a JPEG, PNG, WebP, GIF or AVIF image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Images must be 20 MB or smaller.');
      return;
    }
    setError(null);
    if (live && setImage) {
      const formData = new FormData();
      formData.append('file', file, file.name);
      if (alt.trim()) formData.set('alt', alt.trim());
      setPreview(URL.createObjectURL(file));
      startTransition(async () => {
        const result = await setImage(formData);
        if (result.ok) {
          toast(result.message ?? 'Image saved.');
          setPreview(null);
        } else setError(result.error);
      });
      return;
    }
    // New collection: the file rides along with the create form.
    const transfer = new DataTransfer();
    transfer.items.add(file);
    if (inputRef.current) inputRef.current.files = transfer.files;
    setPreview(URL.createObjectURL(file));
  }

  function clear() {
    setError(null);
    if (live && removeImage) {
      startTransition(async () => {
        const result = await removeImage();
        if (result.ok) toast(result.message ?? 'Image removed.');
        else setError(result.error);
      });
      return;
    }
    if (inputRef.current) inputRef.current.value = '';
    setPreview(null);
  }

  const shown = preview ?? saved?.renditions.find((r) => r.width >= 600)?.url ?? saved?.url ?? null;

  return (
    <Card
      title="Cover image"
      description="Shown at the top of the collection page and on collection cards and link previews. Wide images (16:9 or 3:1) work best."
    >
      <input
        ref={inputRef}
        type="file"
        name={live ? undefined : 'image'}
        accept={IMAGE_ACCEPT.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-label="Cover image"
        disabled={!canWrite}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (live) {
            choose(file);
            e.target.value = '';
          } else if (file) {
            if (file.size > MAX_IMAGE_BYTES || !IMAGE_ACCEPT.includes(file.type)) {
              e.target.value = '';
              setError(
                file.size > MAX_IMAGE_BYTES
                  ? 'Images must be 20 MB or smaller.'
                  : 'Use a JPEG, PNG, WebP, GIF or AVIF image.',
              );
              return;
            }
            setError(null);
            setPreview(URL.createObjectURL(file));
          }
        }}
      />
      {shown ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shown}
              alt={alt}
              className={`aspect-[3/1] w-full object-cover ${pending ? 'opacity-60' : ''}`}
            />
            {pending ? (
              <span className="absolute inset-0 flex items-center justify-center text-sm font-medium text-slate-700">
                Saving…
              </span>
            ) : null}
          </div>
          {canWrite ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass('secondary', 'sm')}
                disabled={pending}
                onClick={() => inputRef.current?.click()}
              >
                <Icon name="upload" className="-ml-0.5 h-4 w-4 text-slate-500" />
                Replace
              </button>
              <button
                type="button"
                className={`${buttonClass('ghost', 'sm')} text-red-600 hover:text-red-700`}
                disabled={pending}
                onClick={clear}
              >
                <Icon name="trash" className="-ml-0.5 h-4 w-4" />
                Remove
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          disabled={!canWrite || pending}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            if (!canWrite) return;
            e.preventDefault();
            setDropActive(true);
          }}
          onDragLeave={() => setDropActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDropActive(false);
            choose(e.dataTransfer.files[0]);
          }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center transition-colors ${
            dropActive
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/40'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
            <Icon name="image" className="h-5 w-5" />
          </span>
          <span className="text-sm font-medium text-slate-800">Add a cover image</span>
          <span className="text-xs text-slate-500">
            or drop it here · JPEG, PNG, WebP up to 20 MB
          </span>
        </button>
      )}
      <div className="mt-4 space-y-1.5">
        <label htmlFor="c-image-alt" className={label}>
          Alt text
        </label>
        <input
          id="c-image-alt"
          name="imageAlt"
          form={FORM_ID}
          className={input}
          value={alt}
          maxLength={512}
          disabled={!canWrite}
          onChange={(e) => onAltChange(e.target.value)}
          placeholder="Describe the image for screen readers and search engines"
        />
        <p className={hint}>Saved with the collection.</p>
      </div>
      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
    </Card>
  );
}
