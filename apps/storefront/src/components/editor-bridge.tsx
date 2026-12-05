'use client';

import type { PreviewMessage } from '@repo/contracts';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Runs only inside the admin theme editor's preview frame. Talks to the editor with
 * postMessage (checked against the admin origin): re-renders when the draft changes, scrolls
 * to and highlights the section being edited, and reports which section was clicked.
 */
export function EditorBridge({ adminOrigin }: { adminOrigin: string }) {
  const router = useRouter();

  useEffect(() => {
    if (window.parent === window) return;
    const send = (message: PreviewMessage) => window.parent.postMessage(message, adminOrigin);

    // The selected section or block. A block just added only appears after the refresh, so
    // highlighting retries for a moment and scrolls to it the first time it is found.
    let wanted: string | null = null;
    let shown = false;
    let retry: ReturnType<typeof setInterval> | undefined;
    const highlight = () => {
      if (!wanted) return;
      const el = document.querySelector(`[data-section="${CSS.escape(wanted)}"]`);
      if (!el) return;
      if (!el.hasAttribute('data-section-active')) {
        document.querySelectorAll('[data-section-active]').forEach((other) => {
          other.removeAttribute('data-section-active');
        });
        el.setAttribute('data-section-active', '');
      }
      if (!shown) {
        shown = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    const keepHighlighting = () => {
      clearInterval(retry);
      let tries = 0;
      retry = setInterval(() => {
        highlight();
        if (++tries >= 15) clearInterval(retry);
      }, 200);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== adminOrigin) return;
      const data = event.data as PreviewMessage | null;
      if (!data || data.source !== 'cp-editor') return;
      if (data.type === 'refresh') {
        router.refresh();
        keepHighlighting();
      }
      if (data.type === 'select') {
        wanted = data.section;
        shown = false;
        highlight();
        if (!shown) keepHighlighting();
      }
    };
    const onClick = (event: MouseEvent) => {
      const el = (event.target as Element | null)?.closest('[data-section]');
      const section = el?.getAttribute('data-section');
      if (section) send({ source: 'cp-preview', type: 'section', section });
    };

    window.addEventListener('message', onMessage);
    document.addEventListener('click', onClick, true);
    document.body.setAttribute('data-editor-preview', '');
    send({ source: 'cp-preview', type: 'ready' });
    return () => {
      clearInterval(retry);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('click', onClick, true);
    };
  }, [adminOrigin, router]);

  return (
    <style>{`
      body[data-editor-preview] [data-section] { position: relative; }
      body[data-editor-preview] [data-section]:hover { outline: 2px dashed rgb(10 188 38 / 0.6); outline-offset: -2px; }
      body[data-editor-preview] [data-section-active] { outline: 2px solid #0a7f25 !important; outline-offset: -2px; }
    `}</style>
  );
}
