'use client';

import { useId, useState } from 'react';
import { useField } from '@/components/form';
import { uploadThemeAssetAction } from '../../settings/theme/editor/actions';

/** The social share picture: paste a link or upload a file (stored with the theme's assets). */
export function ShareImageField({
  storeId,
  defaultValue,
}: {
  storeId: string;
  defaultValue: string;
}) {
  const name = 'seo.shareImageUrl';
  const { id, error, value: initial } = useField(name, defaultValue);
  const [url, setUrl] = useState(initial ?? '');
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileId = useId();

  async function upload(file: File) {
    setBusy(true);
    setUploadError('');
    const form = new FormData();
    form.append('file', file);
    const result = await uploadThemeAssetAction(storeId, form);
    setBusy(false);
    if (result.ok) setUrl(result.data.url);
    else setUploadError(result.error);
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-900">
        Social sharing image
      </label>
      <div className="flex flex-wrap items-start gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- a merchant-supplied link.
          <img
            src={url}
            alt=""
            className="h-20 w-36 rounded-lg border border-slate-200 object-cover"
          />
        ) : (
          <div className="grid h-20 w-36 place-items-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400">
            No image
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={id}
            name={name}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            maxLength={500}
            aria-invalid={error ? true : undefined}
            className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-slate-900 focus:outline-none"
          />
          <div className="flex items-center gap-3 text-sm">
            <label
              htmlFor={fileId}
              className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              {busy ? 'Uploading…' : 'Upload image'}
            </label>
            <input
              id={fileId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
                e.target.value = '';
              }}
            />
            {url ? (
              <button type="button" onClick={() => setUrl('')} className="text-slate-500 underline">
                Remove
              </button>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            Shown when your store link is shared on WhatsApp, Facebook or X. Best at 1200 × 630
            pixels. Product pages use their own product photo.
          </p>
          {error || uploadError ? (
            <p role="alert" className="text-xs text-red-700">
              {error || uploadError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
