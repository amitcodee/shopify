'use client';

import {
  type BlogBlock,
  type BlogBlockType,
  type BlogPost,
  type BlogPostInput,
  blogBlocksToText,
  newBlogBlock,
  readingMinutes,
  seoChecks,
  seoScore,
  wordCount,
} from '@repo/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { Icon } from '@/components/icons';
import { Badge, buttonClass, inputClass } from '@/components/ui';
import { toast } from '@/lib/toast';
import { saveBlogPostAction } from './actions';
import { AutoTextarea, BLOCK_MENU, BlockFields, blockLabel, ImageUpload } from './block-editors';
import { CharCount, ScoreRing, SearchPreview, SeoScoreCard, SocialPreview } from './seo-panel';

type Visibility = 'draft' | 'published' | 'scheduled';

type State = {
  title: string;
  handle: string;
  excerpt: string;
  author: string;
  tags: string;
  blocks: BlogBlock[];
  coverImageUrl: string;
  coverImageAlt: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  noindex: boolean;
  visibility: Visibility;
  /** datetime-local value in the merchant's own time zone. */
  scheduleAt: string;
};

/** "Wash Linen — the Right Way?" → "wash-linen-the-right-way" (the API's handle format). */
const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');

const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

/** ISO → "2026-05-01T09:30" in the browser's time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Plain-text posts written before blocks existed open as paragraphs. */
function initialBlocks(post: BlogPost | null): BlogBlock[] {
  if (post?.blocks.length) return post.blocks;
  if (post?.body)
    return post.body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((text) => ({ id: newId(), type: 'paragraph' as const, text }));
  return [{ id: newId(), type: 'paragraph', text: '' }];
}

function fromPost(post: BlogPost | null, defaultAuthor: string): State {
  const status = post?.status ?? 'draft';
  return {
    title: post?.title ?? '',
    handle: post?.handle ?? '',
    excerpt: post?.excerpt ?? '',
    author: post?.author ?? defaultAuthor,
    tags: post?.tags.join(', ') ?? '',
    blocks: initialBlocks(post),
    coverImageUrl: post?.coverImageUrl ?? '',
    coverImageAlt: post?.coverImageAlt ?? '',
    seoTitle: post?.seoTitle ?? '',
    seoDescription: post?.seoDescription ?? '',
    focusKeyword: post?.focusKeyword ?? '',
    noindex: post?.noindex ?? false,
    visibility: status,
    scheduleAt: status === 'scheduled' ? toLocalInput(post?.publishedAt ?? null) : '',
  };
}

function toInput(s: State, post: BlogPost | null): BlogPostInput {
  let publishedAt: string | null = null;
  if (s.visibility === 'published') {
    // Keep the original date of a post that is already live; otherwise go live now.
    publishedAt =
      post?.status === 'published' && post.publishedAt
        ? post.publishedAt
        : new Date().toISOString();
  } else if (s.visibility === 'scheduled' && s.scheduleAt) {
    publishedAt = new Date(s.scheduleAt).toISOString();
  }
  return {
    title: s.title.trim(),
    handle: slugify(s.handle) || undefined,
    excerpt: s.excerpt.trim(),
    body: '',
    author: s.author.trim(),
    tags: s.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 20),
    publishedAt,
    blocks: s.blocks,
    coverImageUrl: s.coverImageUrl,
    coverImageAlt: s.coverImageAlt.trim(),
    seoTitle: s.seoTitle.trim(),
    seoDescription: s.seoDescription.trim(),
    focusKeyword: s.focusKeyword.trim(),
    noindex: s.noindex,
  };
}

function InsertMenu({
  onPick,
  onClose,
}: {
  onPick: (t: BlogBlockType) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  const groups = ['Write', 'Answer engines', 'Media', 'Shop'] as const;
  return (
    <div
      ref={ref}
      role="menu"
      className="absolute left-1/2 z-30 mt-2 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
    >
      {groups.map((g) => (
        <div key={g} className="mb-2 last:mb-0">
          <p className="px-2 pt-1 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            {g === 'Answer engines' ? 'For Google & AI answers' : g}
          </p>
          <div className="grid gap-1 sm:grid-cols-2">
            {BLOCK_MENU.filter((b) => b.group === g).map((b) => (
              <button
                key={b.type}
                type="button"
                role="menuitem"
                onClick={() => onPick(b.type)}
                className="flex items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${g === 'Answer engines' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-600'}`}
                >
                  <Icon name={b.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{b.label}</span>
                  <span className="block text-xs leading-4 text-slate-500">{b.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Inserter({
  onPick,
  disabled,
  prominent,
}: {
  onPick: (t: BlogBlockType) => void;
  disabled?: boolean;
  prominent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (disabled) return <div className="h-3" />;
  return (
    <div className={`group/ins relative flex justify-center ${prominent ? 'py-3' : 'h-5'}`}>
      {!prominent ? (
        <div className="absolute inset-x-0 top-1/2 h-px bg-indigo-200 opacity-0 transition group-hover/ins:opacity-100" />
      ) : null}
      <button
        type="button"
        aria-label="Add block"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={
          prominent
            ? 'relative inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-600'
            : `relative grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-white shadow transition ${open ? 'opacity-100' : 'opacity-0 group-hover/ins:opacity-100 focus:opacity-100'}`
        }
      >
        <Icon name="plus" className={prominent ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
        {prominent ? 'Add block' : null}
      </button>
      {open ? (
        <InsertMenu
          onClose={close}
          onPick={(t) => {
            setOpen(false);
            onPick(t);
          }}
        />
      ) : null}
    </div>
  );
}

export function PostEditor({
  storeId,
  post,
  canWrite,
  storeUrl,
  defaultAuthor,
}: {
  storeId: string;
  post: BlogPost | null;
  canWrite: boolean;
  storeUrl: string;
  defaultAuthor: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState<BlogPost | null>(post);
  const [initial] = useState<State>(() => fromPost(post, defaultAuthor));
  const [s, setS] = useState<State>(initial);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [error, setError] = useState<{ message: string; fields: Record<string, string> } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const [handleTouched, setHandleTouched] = useState(Boolean(post));
  const disabled = !canWrite;
  const dirty = JSON.stringify(s) !== baseline;
  const set = <K extends keyof State>(key: K, value: State[K]) =>
    setS((prev) => ({ ...prev, [key]: value }));
  const storeHost = storeUrl.replace(/^https?:\/\//, '');

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const words = useMemo(() => wordCount(blogBlocksToText(s.blocks)), [s.blocks]);
  const checks = useMemo(
    () =>
      seoChecks({
        title: s.title,
        seoTitle: s.seoTitle,
        seoDescription: s.seoDescription,
        excerpt: s.excerpt,
        focusKeyword: s.focusKeyword,
        handle: s.handle,
        coverImageUrl: s.coverImageUrl,
        coverImageAlt: s.coverImageAlt,
        author: s.author,
        blocks: s.blocks,
      }),
    [s],
  );
  const score = seoScore(checks);

  const save = useCallback(() => {
    if (disabled || pending) return;
    if (!s.title.trim()) {
      setError({ message: 'Give the post a title first.', fields: { title: 'Required' } });
      return;
    }
    if (s.visibility === 'scheduled' && !s.scheduleAt) {
      setError({ message: 'Pick when the post should go live.', fields: {} });
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await saveBlogPostAction(storeId, saved?.id ?? null, toInput(s, saved));
      if (!result.ok) {
        setError({ message: result.error, fields: result.fields ?? {} });
        toast(result.error, { tone: 'error' });
        return;
      }
      const next = fromPost(result.data, defaultAuthor);
      setSaved(result.data);
      setS(next);
      setBaseline(JSON.stringify(next));
      setHandleTouched(true);
      toast(
        result.data.status === 'published'
          ? 'Post published.'
          : result.data.status === 'scheduled'
            ? 'Post scheduled.'
            : 'Draft saved.',
      );
      if (!saved) router.replace(`/s/${storeId}/online-store/blog/${result.data.id}`);
      else router.refresh();
    });
  }, [disabled, pending, s, saved, storeId, defaultAuthor, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const updateBlock = (i: number, b: BlogBlock) =>
    set(
      'blocks',
      s.blocks.map((x, j) => (j === i ? b : x)),
    );
  const insertAt = (i: number, type: BlogBlockType) => {
    const blocks = [...s.blocks];
    blocks.splice(i, 0, newBlogBlock(type, newId()));
    set('blocks', blocks);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(
          // Takeaways open on their first point, not on the box title.
          type === 'takeaways'
            ? `[data-block-index="${i}"] textarea`
            : `[data-block-index="${i}"] textarea, [data-block-index="${i}"] input`,
        )
        ?.focus(),
    );
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= s.blocks.length) return;
    const blocks = [...s.blocks];
    [blocks[i], blocks[j]] = [blocks[j]!, blocks[i]!];
    set('blocks', blocks);
  };

  const status = saved?.status ?? 'draft';
  const liveUrl = saved && status === 'published' ? `${storeUrl}/blog/${saved.handle}` : null;
  const keyword = s.focusKeyword.trim();

  return (
    <div className="pb-16">
      {/* Top bar */}
      <div className="sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Link
          href={`/s/${storeId}/online-store/blog`}
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
        >
          ← Blog
        </Link>
        <Badge tone={status === 'published' ? 'green' : status === 'scheduled' ? 'blue' : 'gray'}>
          {status}
        </Badge>
        <span className="text-xs text-slate-500" aria-live="polite">
          {pending
            ? 'Saving…'
            : dirty
              ? 'Unsaved changes'
              : saved
                ? 'All changes saved'
                : 'New post'}
        </span>
        <span className="hidden text-xs text-slate-400 sm:inline">
          {words.toLocaleString()} words · {readingMinutes(words)} min read
        </span>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-2 lg:flex">
            <ScoreRing score={score} size={34} />
          </span>
          {liveUrl ? (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass('secondary', 'sm')}
            >
              <Icon name="external" className="h-4 w-4" /> View post
            </a>
          ) : null}
          {canWrite ? (
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className={buttonClass('primary', 'sm')}
            >
              {pending
                ? 'Saving…'
                : s.visibility === 'published' && status !== 'published'
                  ? 'Publish'
                  : s.visibility === 'scheduled' && status !== 'scheduled'
                    ? 'Schedule'
                    : saved
                      ? 'Save'
                      : 'Save draft'}
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p className="font-medium">{error.message}</p>
          {Object.entries(error.fields).length ? (
            <ul className="mt-1 list-disc pl-5">
              {Object.entries(error.fields)
                .slice(0, 6)
                .map(([k, v]) => (
                  <li key={k}>
                    {k.startsWith('blocks.')
                      ? `${blockLabel(s.blocks[Number(k.split('.')[1])]?.type ?? 'paragraph')} block`
                      : k}
                    : {v}
                  </li>
                ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Writing column */}
        <div className="min-w-0">
          <div className="mx-auto max-w-3xl">
            <ImageUpload
              storeId={storeId}
              url={s.coverImageUrl}
              onChange={(u) => set('coverImageUrl', u)}
              disabled={disabled}
              tall
              label="Add a cover image"
            />
            {s.coverImageUrl ? (
              <input
                aria-label="Cover image alt text"
                value={s.coverImageAlt}
                disabled={disabled}
                onChange={(e) => set('coverImageAlt', e.target.value)}
                placeholder="Describe the cover image (alt text)"
                maxLength={200}
                className={`${inputClass} mt-2 w-full ${!s.coverImageAlt ? 'border-amber-300' : ''}`}
              />
            ) : null}

            <AutoTextarea
              aria-label="Title"
              value={s.title}
              disabled={disabled}
              onChange={(v) => {
                const title = v.replace(/\n/g, ' ');
                // A new post's URL follows its title until the merchant edits the URL.
                setS((prev) => ({
                  ...prev,
                  title,
                  handle: handleTouched ? prev.handle : slugify(title),
                }));
              }}
              placeholder="Post title"
              maxLength={200}
              className={`mt-8 block w-full border-0 bg-transparent p-0 text-3xl leading-tight font-bold tracking-tight text-slate-900 placeholder:text-slate-300 focus:ring-0 focus:outline-none sm:text-4xl ${error?.fields.title ? 'underline decoration-red-400' : ''}`}
            />
            <AutoTextarea
              aria-label="Summary"
              value={s.excerpt}
              disabled={disabled}
              onChange={(v) => set('excerpt', v)}
              placeholder="A one or two sentence summary. Shown under the title, in the blog list and in search results."
              maxLength={500}
              className="mt-4 block w-full border-0 bg-transparent p-0 text-lg leading-relaxed text-slate-600 placeholder:text-slate-300 focus:ring-0 focus:outline-none"
            />

            <div className="mt-8 border-t border-slate-200 pt-4">
              {s.blocks.length === 0 ? (
                <Inserter prominent onPick={(t) => insertAt(0, t)} disabled={disabled} />
              ) : (
                <Inserter onPick={(t) => insertAt(0, t)} disabled={disabled} />
              )}
              {s.blocks.map((b, i) => (
                <div key={b.id}>
                  <div
                    data-block-index={i}
                    className={`group/block relative rounded-xl border bg-white transition ${
                      b.type === 'paragraph' || b.type === 'heading'
                        ? 'border-transparent px-3 py-2 hover:border-slate-200 focus-within:border-slate-200'
                        : 'border-slate-200 p-4 shadow-xs'
                    } ${error && Object.keys(error.fields).some((k) => k.startsWith(`blocks.${i}.`)) ? '!border-red-300' : ''}`}
                  >
                    {b.type !== 'paragraph' && b.type !== 'heading' && b.type !== 'divider' ? (
                      <p className="mb-3 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                        {blockLabel(b.type)}
                      </p>
                    ) : null}
                    <BlockFields
                      block={b}
                      storeId={storeId}
                      disabled={disabled}
                      onChange={(nb) => updateBlock(i, nb)}
                    />
                    {!disabled ? (
                      <div className="absolute top-1.5 -right-2 flex translate-x-full flex-col gap-0.5 opacity-0 transition group-hover/block:opacity-100 focus-within:opacity-100 max-xl:top-1 max-xl:right-1 max-xl:translate-x-0 max-xl:flex-row max-xl:rounded-lg max-xl:border max-xl:border-slate-200 max-xl:bg-white max-xl:shadow-sm">
                        <button
                          type="button"
                          aria-label="Move up"
                          disabled={i === 0}
                          onClick={() => move(i, -1)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 disabled:opacity-30"
                        >
                          <Icon name="selector" className="h-4 w-4 rotate-180" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move down"
                          disabled={i === s.blocks.length - 1}
                          onClick={() => move(i, 1)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 disabled:opacity-30"
                        >
                          <Icon name="selector" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Duplicate block"
                          onClick={() => {
                            const blocks = [...s.blocks];
                            blocks.splice(i + 1, 0, { ...structuredClone(b), id: newId() });
                            set('blocks', blocks);
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700"
                        >
                          <Icon name="layers" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete block"
                          onClick={() =>
                            set(
                              'blocks',
                              s.blocks.filter((_, j) => j !== i),
                            )
                          }
                          className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <Inserter
                    onPick={(t) => insertAt(i + 1, t)}
                    disabled={disabled}
                    prominent={i === s.blocks.length - 1}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-slate-900">Visibility</h2>
            <div className="mt-3 space-y-2">
              {(
                [
                  ['draft', 'Draft', 'Only you and your staff can see it.'],
                  [
                    'published',
                    status === 'published' ? 'Published' : 'Publish now',
                    'Live on your store at /blog.',
                  ],
                  ['scheduled', 'Schedule', 'Goes live on its own at a set time.'],
                ] as const
              ).map(([v, label, hint]) => (
                <label
                  key={v}
                  className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 ${s.visibility === v ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value={v}
                    checked={s.visibility === v}
                    disabled={disabled}
                    onChange={() => set('visibility', v)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{label}</span>
                    <span className="block text-xs text-slate-500">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {s.visibility === 'scheduled' ? (
              <label className="mt-3 block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Go live at (your time)
                </span>
                <input
                  type="datetime-local"
                  value={s.scheduleAt}
                  disabled={disabled}
                  onChange={(e) => set('scheduleAt', e.target.value)}
                  className={`${inputClass} w-full`}
                />
              </label>
            ) : null}
            {saved?.publishedAt && status === 'published' ? (
              <p className="mt-3 text-xs text-slate-500">
                Published {new Date(saved.publishedAt).toLocaleString()} · updated{' '}
                {new Date(saved.updatedAt).toLocaleDateString()}
              </p>
            ) : null}
          </section>

          <SeoScoreCard checks={checks} score={score} />

          <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-slate-900">Search appearance</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">How the post shows up on Google.</p>
            <div className="mt-4">
              <SearchPreview
                storeHost={storeHost}
                handle={s.handle}
                title={s.title}
                seoTitle={s.seoTitle}
                seoDescription={s.seoDescription}
                excerpt={s.excerpt}
                publishedLabel={
                  saved?.publishedAt
                    ? new Date(saved.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : null
                }
              />
            </div>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                  Focus keyword
                  {keyword ? (
                    <span className="font-normal text-slate-400">what shoppers search for</span>
                  ) : null}
                </span>
                <input
                  value={s.focusKeyword}
                  disabled={disabled}
                  onChange={(e) => set('focusKeyword', e.target.value)}
                  placeholder="e.g. how to wash linen"
                  maxLength={80}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                  Search title <CharCount n={(s.seoTitle || s.title).length} min={30} max={60} />
                </span>
                <input
                  value={s.seoTitle}
                  disabled={disabled}
                  onChange={(e) => set('seoTitle', e.target.value)}
                  placeholder={s.title || 'Defaults to the post title'}
                  maxLength={120}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                  Meta description{' '}
                  <CharCount n={(s.seoDescription || s.excerpt).length} min={120} max={160} />
                </span>
                <textarea
                  value={s.seoDescription}
                  disabled={disabled}
                  onChange={(e) => set('seoDescription', e.target.value)}
                  placeholder={s.excerpt || 'Defaults to the summary'}
                  rows={3}
                  maxLength={320}
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">URL</span>
                <span className="flex items-stretch overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-3 focus-within:ring-indigo-500/15">
                  <span className="flex items-center bg-slate-50 px-2.5 text-xs text-slate-500">
                    /blog/
                  </span>
                  <input
                    value={s.handle}
                    disabled={disabled}
                    onChange={(e) => {
                      setHandleTouched(true);
                      set('handle', e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'));
                    }}
                    placeholder="generated-from-title"
                    maxLength={120}
                    className="min-w-0 flex-1 border-0 px-2 py-2 text-sm focus:ring-0 focus:outline-none"
                  />
                </span>
                {saved && s.handle !== saved.handle ? (
                  <span className="mt-1 block text-xs text-amber-700">
                    Changing the URL breaks links people already shared.
                  </span>
                ) : null}
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-slate-900">Social preview</h2>
            <p className="mt-0.5 mb-3 text-[13px] text-slate-500">
              WhatsApp, Facebook, X and LinkedIn show this card.
            </p>
            <SocialPreview
              storeHost={storeHost}
              title={s.seoTitle || s.title}
              description={s.seoDescription || s.excerpt}
              image={s.coverImageUrl}
            />
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
            <h2 className="text-base font-semibold text-slate-900">Organization</h2>
            <div className="mt-3 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">Author</span>
                <input
                  value={s.author}
                  disabled={disabled}
                  onChange={(e) => set('author', e.target.value)}
                  maxLength={100}
                  placeholder="A real name builds trust"
                  className={`${inputClass} w-full`}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">Tags</span>
                <input
                  value={s.tags}
                  disabled={disabled}
                  onChange={(e) => set('tags', e.target.value)}
                  placeholder="care guide, linen"
                  className={`${inputClass} w-full`}
                />
                <span className="mt-1 block text-xs text-slate-500">
                  Comma separated. The first tag is the post’s topic.
                </span>
              </label>
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={s.noindex}
                  disabled={disabled}
                  onChange={(e) => set('noindex', e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-sm text-slate-800">Hide from search engines</span>
                  <span className="block text-xs text-slate-500">
                    Still reachable by its link; left out of the sitemap.
                  </span>
                </span>
              </label>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
