'use client';

import { videoEmbedUrl } from '@repo/contracts';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { Dialog } from '@/components/dialog';
import { Icon } from '@/components/icons';
import { Alert, buttonClass, inputClass } from '@/components/ui';
import { captureVideoPoster, externalThumb, VIDEO_ACCEPT, videoFileError } from './video-media';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Adds one video: an uploaded file (MP4, MOV or WebM; the poster frame is captured here in
 * the browser) or a YouTube/Vimeo link played in its embed.
 */
export function VideoDialog({
  error,
  pending,
  onClose,
  onUpload,
  onLink,
}: {
  error: string | null;
  pending: boolean;
  onClose: () => void;
  onUpload: (formData: FormData) => void;
  onLink: (url: string, alt: string) => void;
}) {
  const [tab, setTab] = useState<'file' | 'link'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [alt, setAlt] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const ids = useId();

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function choose(next: File | undefined) {
    if (!next) return;
    const problem = videoFileError(next);
    setLocalError(problem);
    if (problem) return;
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError(null);
    if (tab === 'link') {
      if (!videoEmbedUrl(link)) {
        setLocalError('Paste a YouTube or Vimeo link, such as https://youtu.be/…');
        return;
      }
      onLink(link, alt);
      return;
    }
    if (!file) {
      setLocalError('Choose a video file.');
      return;
    }
    setPreparing(true);
    const poster = await captureVideoPoster(file);
    setPreparing(false);
    const formData = new FormData();
    formData.append('file', file, file.name);
    if (poster) formData.append('poster', poster, 'poster.jpg');
    if (alt.trim()) formData.set('alt', alt.trim());
    onUpload(formData);
  }

  const embed = tab === 'link' ? videoEmbedUrl(link) : null;
  const thumb = embed ? externalThumb(link) : null;
  const busy = pending || preparing;
  const shownError = localError ?? error;

  return (
    <Dialog
      title="Add video"
      description="Videos play in the product gallery. The first item in the gallery is the cover."
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={buttonClass('secondary')} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={`${ids}-form`}
            className={buttonClass('primary')}
            disabled={busy || (tab === 'file' ? !file : !link.trim())}
          >
            {preparing ? 'Preparing…' : pending ? 'Uploading…' : 'Add video'}
          </button>
        </>
      }
    >
      <form id={`${ids}-form`} onSubmit={submit} className="space-y-4">
        <div
          role="tablist"
          aria-label="Video source"
          className="flex gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              ['file', 'Upload file', 'upload'],
              ['link', 'YouTube or Vimeo link', 'link'],
            ] as const
          ).map(([value, text, icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => {
                setTab(value);
                setLocalError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                tab === value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon name={icon} className="h-4 w-4" />
              {text}
            </button>
          ))}
        </div>

        {tab === 'file' ? (
          <div>
            <input
              ref={inputRef}
              type="file"
              accept={VIDEO_ACCEPT.join(',')}
              className="sr-only"
              tabIndex={-1}
              aria-label="Video file"
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {file && preview ? (
              <div className="space-y-2">
                <video
                  src={preview}
                  controls
                  muted
                  playsInline
                  className="aspect-video w-full rounded-lg bg-slate-900 object-contain"
                />
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="min-w-0 truncate">
                    {file.name} · {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    className="font-medium text-indigo-600 hover:text-indigo-500"
                    onClick={() => inputRef.current?.click()}
                  >
                    Choose another
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  choose(e.dataTransfer.files[0]);
                }}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-500 shadow-xs ring-1 ring-slate-200">
                  <Icon name="video" className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium text-slate-800">
                  Choose a video or drop it here
                </span>
                <span className="text-xs text-slate-500">MP4, MOV or WebM, up to 100 MB</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor={`${ids}-link`}
                className="block text-[13px] font-medium text-slate-800"
              >
                Video link
              </label>
              <input
                id={`${ids}-link`}
                type="url"
                inputMode="url"
                autoFocus
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                className={`${inputClass} w-full py-2`}
              />
              <p className="text-xs leading-5 text-slate-500">
                YouTube (also Shorts and youtu.be links) or Vimeo. It plays in the privacy-friendly
                embed, with no tracking cookies until the shopper presses play.
              </p>
            </div>
            {embed ? (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" className="h-14 w-24 rounded-md object-cover" />
                ) : (
                  <span className="flex h-14 w-24 items-center justify-center rounded-md bg-slate-800 text-white">
                    <Icon name="play" className="h-5 w-5" />
                  </span>
                )}
                <span className="text-sm text-slate-700">
                  <span className="font-medium">
                    {embed.provider === 'youtube' ? 'YouTube' : 'Vimeo'}
                  </span>{' '}
                  video found
                  <span className="block text-xs text-slate-500">ID {embed.id}</span>
                </span>
              </div>
            ) : null}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor={`${ids}-alt`} className="block text-[13px] font-medium text-slate-800">
            Description <span className="font-normal text-slate-400">(alt text)</span>
          </label>
          <input
            id={`${ids}-alt`}
            value={alt}
            maxLength={512}
            onChange={(e) => setAlt(e.target.value)}
            placeholder="e.g. Model turning around in the blue kurta"
            className={`${inputClass} w-full py-2`}
          />
        </div>

        {shownError ? <Alert tone="error">{shownError}</Alert> : null}
      </form>
    </Dialog>
  );
}
