'use client';

import { type DragEvent, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { Alert, buttonClass, Card } from '@/components/ui';
import type { ActionResult } from './actions';
import { VideoDialog } from './video-dialog';
import { externalThumb } from './video-media';

const IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_ITEMS = 50;
/** Server actions take 25 MB per request; images go up in batches below that. */
const BATCH_BYTES = 22 * 1024 * 1024;
const BATCH_FILES = 10;

/** Media chosen before the product exists; uploaded in this order right after it is created. */
export type StagedItem =
  | { id: string; kind: 'image'; file: File; preview: string }
  | {
      id: string;
      kind: 'video';
      file: File;
      poster: Blob | null;
      alt: string;
      preview: string | null;
    }
  | { id: string; kind: 'link'; url: string; alt: string; preview: string | null }
  /** A photo on the web (e.g. found by the AI assistant), imported after the product is saved. */
  | { id: string; kind: 'remote'; url: string; preview: string | null };

export interface MediaUploaders {
  upload: (productId: string, formData: FormData) => Promise<ActionResult>;
  uploadVideo: (productId: string, formData: FormData) => Promise<ActionResult>;
  addExternalVideo: (productId: string, url: string, alt: string) => Promise<ActionResult>;
  importImage?: (productId: string, url: string, alt: string) => Promise<ActionResult>;
}

/** Staged items for photos found on the web (shown with their preview, imported on save). */
export function remoteStagedItems(
  images: { url: string; thumbnail: string | null }[],
): StagedItem[] {
  return images.map((i) => ({ id: nextId(), kind: 'remote', url: i.url, preview: i.thumbnail }));
}

let seq = 0;
const nextId = () => `staged-${++seq}`;

/**
 * Uploads staged media to a newly created product, keeping the chosen order (the first item
 * becomes the cover). Consecutive images share requests. Returns the errors, if any.
 */
export async function uploadStagedMedia(
  productId: string,
  items: StagedItem[],
  uploaders: MediaUploaders,
  onProgress: (text: string) => void,
): Promise<string[]> {
  const errors: string[] = [];
  let done = 0;
  for (let i = 0; i < items.length;) {
    const item = items[i]!;
    onProgress(`Uploading media ${done + 1} of ${items.length}…`);
    if (item.kind === 'image') {
      const group: File[] = [];
      let size = 0;
      while (i < items.length) {
        const next = items[i]!;
        if (next.kind !== 'image') break;
        if (group.length && (group.length >= BATCH_FILES || size + next.file.size > BATCH_BYTES))
          break;
        group.push(next.file);
        size += next.file.size;
        i++;
      }
      const formData = new FormData();
      for (const file of group) formData.append('files', file, file.name);
      const result = await uploaders.upload(productId, formData);
      if (!result.ok) errors.push(result.error);
      done += group.length;
      continue;
    }
    if (item.kind === 'video') {
      const formData = new FormData();
      formData.append('file', item.file, item.file.name);
      if (item.poster) formData.append('poster', item.poster, 'poster.jpg');
      if (item.alt) formData.set('alt', item.alt);
      const result = await uploaders.uploadVideo(productId, formData);
      if (!result.ok) errors.push(`${item.file.name}: ${result.error}`);
    } else if (item.kind === 'remote') {
      const result = uploaders.importImage
        ? await uploaders.importImage(productId, item.url, '')
        : { ok: false as const, error: 'Image import is not available.' };
      if (!result.ok) errors.push(`${item.url}: ${result.error}`);
    } else {
      const result = await uploaders.addExternalVideo(productId, item.url, item.alt);
      if (!result.ok) errors.push(`${item.url}: ${result.error}`);
    }
    done++;
    i++;
  }
  return errors;
}

export function StagedMediaCard({
  items,
  onChange,
  disabled,
  progress,
}: {
  items: StagedItem[];
  onChange: (update: (items: StagedItem[]) => StagedItem[]) => void;
  disabled?: boolean;
  progress?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const room = MAX_ITEMS - items.length;

  // Object URLs are released when the page goes away (items are uploaded or discarded).
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);
  useEffect(
    () => () => {
      for (const item of latest.current) {
        if (item.kind !== 'link' && item.kind !== 'remote' && item.preview)
          URL.revokeObjectURL(item.preview);
      }
    },
    [],
  );

  function addImages(list: FileList | File[]) {
    const problems: string[] = [];
    const added: StagedItem[] = [];
    for (const file of Array.from(list)) {
      if (file.type.startsWith('video/')) {
        problems.push(`Add ${file.name} with “Add video”.`);
      } else if (!(
        IMAGE_ACCEPT.includes(file.type) ||
        (file.type === '' && IMAGE_EXT.test(file.name))
      )) {
        problems.push(`${file.name} is not a supported image. Use JPEG, PNG, WebP, GIF or AVIF.`);
      } else if (file.size > MAX_IMAGE_BYTES) {
        problems.push(`${file.name} is larger than 20 MB.`);
      } else if (added.length >= room) {
        problems.push(`A product can have up to ${MAX_ITEMS} media items.`);
        break;
      } else {
        added.push({ id: nextId(), kind: 'image', file, preview: URL.createObjectURL(file) });
      }
    }
    setError(problems.length ? problems.join(' ') : null);
    if (added.length) onChange((prev) => [...prev, ...added]);
  }

  function remove(id: string) {
    onChange((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item && item.kind !== 'link' && item.kind !== 'remote' && item.preview)
        URL.revokeObjectURL(item.preview);
      return prev.filter((i) => i.id !== id);
    });
  }

  function makeCover(id: string) {
    onChange((prev) => {
      const item = prev.find((i) => i.id === id);
      return item ? [item, ...prev.filter((i) => i.id !== id)] : prev;
    });
  }

  const onDrop = (e: DragEvent) => {
    if (disabled || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setDropActive(false);
    addImages(e.dataTransfer.files);
  };

  const buttons = (
    <>
      <button
        type="button"
        className={buttonClass('secondary', 'sm')}
        onClick={() => inputRef.current?.click()}
        disabled={disabled || room <= 0}
      >
        <Icon name="upload" className="-ml-0.5 h-4 w-4 text-slate-500" />
        Add images
      </button>
      <button
        type="button"
        className={buttonClass('ghost', 'sm')}
        onClick={() => setVideoOpen(true)}
        disabled={disabled || room <= 0}
      >
        <Icon name="video" className="-ml-0.5 h-4 w-4 text-slate-500" />
        Add video
      </button>
    </>
  );

  return (
    <Card
      title="Media"
      description={
        items.length
          ? `${items.length} item${items.length === 1 ? '' : 's'} ready · uploaded when you create the product. The first is the cover.`
          : 'Photos and videos for the gallery. The first one is the cover in listings.'
      }
      actions={items.length ? buttons : null}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={IMAGE_ACCEPT.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload images"
        onChange={(e) => {
          if (e.target.files?.length) addImages(e.target.files);
          e.target.value = '';
        }}
      />
      <div
        onDragOver={(e) => {
          if (disabled || !e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropActive(false);
        }}
        onDrop={onDrop}
        className={`rounded-lg transition-shadow ${dropActive ? 'ring-2 ring-indigo-500 ring-offset-4' : ''}`}
      >
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
              <Icon name="image" className="h-5 w-5" />
            </span>
            <div className="mt-3 flex flex-wrap justify-center gap-2">{buttons}</div>
            <p className="mt-2 text-xs text-slate-500">
              or drop images here · JPEG, PNG, WebP, GIF, AVIF up to 20 MB · videos: MP4, MOV, WebM
              up to 100 MB or a YouTube/Vimeo link
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-5">
            {items.map((item, index) => {
              const featured = index === 0;
              const name =
                item.kind === 'link' || item.kind === 'remote' ? item.url : item.file.name;
              return (
                <li
                  key={item.id}
                  className={`group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 ${featured ? 'col-span-2 row-span-2' : ''}`}
                >
                  {item.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.preview}
                      alt=""
                      className="aspect-square h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex aspect-square h-full w-full items-center justify-center bg-slate-800 text-white">
                      <Icon name={item.kind === 'remote' ? 'image' : 'video'} className="h-6 w-6" />
                    </span>
                  )}
                  {item.kind === 'video' || item.kind === 'link' ? (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/70 text-white ring-1 ring-white/40">
                        <Icon name="play" className="ml-0.5 h-4 w-4" strokeWidth={2} />
                      </span>
                    </span>
                  ) : null}
                  <span className="pointer-events-none absolute top-1.5 left-1.5 flex gap-1">
                    {featured ? (
                      <span className="rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
                        Cover
                      </span>
                    ) : null}
                    {item.kind !== 'image' ? (
                      <span className="rounded-md bg-indigo-600/90 px-1.5 py-0.5 text-[11px] font-medium text-white">
                        {item.kind === 'link'
                          ? 'Embed'
                          : item.kind === 'remote'
                            ? 'From link'
                            : 'Video'}
                      </span>
                    ) : null}
                  </span>
                  <span className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                    {index > 0 ? (
                      <button
                        type="button"
                        title="Make cover"
                        aria-label={`Make ${name} the cover`}
                        disabled={disabled}
                        onClick={() => makeCover(item.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-white/95 text-slate-700 shadow-sm ring-1 ring-slate-900/10 hover:bg-white"
                      >
                        <Icon name="star" className="h-3.5 w-3.5" strokeWidth={2.25} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      title="Remove"
                      aria-label={`Remove ${name}`}
                      disabled={disabled}
                      onClick={() => remove(item.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-white/95 text-red-600 shadow-sm ring-1 ring-slate-900/10 hover:bg-white"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </button>
                  </span>
                </li>
              );
            })}
            {room > 0 && !disabled ? (
              <li>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-[13px] font-medium text-slate-500 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-600"
                >
                  <Icon name="plus" className="h-5 w-5" />
                  Add
                  <span className="sr-only"> images</span>
                </button>
              </li>
            ) : null}
          </ul>
        )}
      </div>
      {progress ? <p className="mt-3 text-xs text-slate-600">{progress}</p> : null}
      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
      {videoOpen ? (
        <VideoDialog
          error={null}
          pending={false}
          onClose={() => setVideoOpen(false)}
          onUpload={(formData) => {
            const file = formData.get('file') as File;
            const poster = formData.get('poster');
            const posterBlob = poster instanceof Blob ? poster : null;
            onChange((prev) => [
              ...prev,
              {
                id: nextId(),
                kind: 'video',
                file,
                poster: posterBlob,
                alt: String(formData.get('alt') ?? ''),
                preview: posterBlob ? URL.createObjectURL(posterBlob) : null,
              },
            ]);
            setVideoOpen(false);
          }}
          onLink={(url, alt) => {
            onChange((prev) => [
              ...prev,
              {
                id: nextId(),
                kind: 'link',
                url: url.trim(),
                alt: alt.trim(),
                preview: externalThumb(url),
              },
            ]);
            setVideoOpen(false);
          }}
        />
      ) : null}
    </Card>
  );
}
