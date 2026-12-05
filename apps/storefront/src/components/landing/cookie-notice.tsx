'use client';
/* eslint-disable @next/next/no-html-link-for-pages -- the root layout picks the marketing page from the request path, so links between marketing pages must be full page loads, not client navigations. */

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  getConsentChoice,
  OPEN_COOKIE_SETTINGS_EVENT,
  saveConsent,
  subscribeToConsent,
} from './analytics-consent';

export function CookieNotice() {
  const choice = useSyncExternalStore(subscribeToConsent, getConsentChoice, () => null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const open = () => {
      setStorageError(false);
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
  }, []);

  if (choice !== null && !settingsOpen) return null;

  const choose = (nextChoice: 'essential' | 'analytics') => {
    if (saveConsent(nextChoice)) {
      setSettingsOpen(false);
      setStorageError(false);
    } else {
      setStorageError(true);
    }
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-lg rounded-xl bg-mk-bg/95 p-5 text-sm text-mk-fg-soft shadow-[0_20px_50px_-20px_rgb(10_34_54/0.45)] ring-1 ring-mk-line backdrop-blur-xl backdrop-saturate-150 sm:right-auto sm:bottom-5 sm:left-5 sm:mx-0"
    >
      <p className="font-semibold text-mk-fg">Choose your cookie preferences</p>
      <p className="mt-2 leading-6">
        Essential storage keeps this site working. With your permission, Microsoft Clarity and
        analytics tags configured in Google Tag Manager can measure how visitors use the marketing
        site. Optional analytics stay off unless you choose to allow them.
      </p>
      {storageError ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          We could not save your choice. Enable browser storage and try again; optional analytics
          will remain off.
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => choose('essential')}
          className="rounded-full border border-mk-line px-4 py-2 font-semibold text-mk-fg transition hover:bg-mk-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
        >
          Essential only
        </button>
        <button
          type="button"
          onClick={() => choose('analytics')}
          className="rounded-full bg-mk-fg px-4 py-2 font-semibold text-mk-bg transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
        >
          Allow analytics
        </button>
        <a
          href="/legal/cookies"
          className="ml-1 rounded font-semibold text-mk-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
        >
          Cookie policy
        </a>
      </div>
    </div>
  );
}

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}
      className="rounded hover:text-mk-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
    >
      Cookie settings
    </button>
  );
}
