'use client';

import { useEffect } from 'react';

/**
 * Fills the sign-up email from the marketing site's link (`#email=` or `?email=`), then removes
 * it from the address bar so it does not linger in history or get shared (audit ZAP-02).
 */
export function EmailFromLink() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const fromHash = new URLSearchParams(url.hash.slice(1)).get('email');
    const input = document.querySelector<HTMLInputElement>('form input[name="email"]');
    if (fromHash && input && !input.value) input.value = fromHash.slice(0, 254);
    if (!fromHash && !url.searchParams.has('email')) return;
    url.searchParams.delete('email');
    url.hash = '';
    window.history.replaceState(window.history.state, '', url.toString());
  }, []);
  return null;
}
