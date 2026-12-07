'use client';

import { useState, useTransition } from 'react';
import { Icon } from '@/components/icons';
import { buttonClass } from '@/components/ui';
import { toast } from '@/lib/toast';

/**
 * "View" opens the live product page; while the product is not live (draft, archived or
 * scheduled) "Preview" opens it through a signed link only the admin can make.
 */
export function ProductViewButtons({
  liveUrl,
  live,
  preview,
}: {
  liveUrl: string;
  live: boolean;
  preview: () => Promise<{ ok: true; url: string } | { ok: false; error: string }>;
}) {
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);

  function openPreview(copy = false) {
    // Open the tab now (popup blockers allow it only during the click), fill it in after.
    const tab = copy ? null : window.open('about:blank', '_blank');
    startTransition(async () => {
      const result = await preview();
      if (!result.ok) {
        tab?.close();
        toast(result.error);
        return;
      }
      if (copy) {
        await navigator.clipboard.writeText(result.url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
        toast('Preview link copied. It works for 24 hours.');
        return;
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = result.url;
      } else {
        window.location.href = result.url;
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      {live ? (
        <a
          href={liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('secondary', 'sm')}
        >
          <Icon name="eye" className="-ml-0.5 h-4 w-4 text-slate-500" />
          View live
          <Icon name="arrowUpRight" className="h-3.5 w-3.5 text-slate-400" />
        </a>
      ) : (
        <>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={pending}
            onClick={() => openPreview()}
          >
            <Icon name="eye" className="-ml-0.5 h-4 w-4 text-slate-500" />
            {pending ? 'Opening…' : 'Preview'}
            <Icon name="arrowUpRight" className="h-3.5 w-3.5 text-slate-400" />
          </button>
          <button
            type="button"
            className={buttonClass('ghost', 'sm')}
            disabled={pending}
            title="Copy a preview link to share (valid for 24 hours)"
            onClick={() => openPreview(true)}
          >
            <Icon name={copied ? 'check' : 'link'} className="h-4 w-4 text-slate-500" />
            <span className="sr-only sm:not-sr-only">{copied ? 'Copied' : 'Copy link'}</span>
          </button>
        </>
      )}
    </div>
  );
}
