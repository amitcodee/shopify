'use client';

import { type FormEvent, useId } from 'react';

/**
 * "Enter your email → Start free trial": a GET form to the admin sign-up, which prefills the
 * email (the storefront CSP allows form submissions to the admin origin). With JavaScript the
 * email travels in the URL fragment, which browsers never send to servers, so it stays out of
 * access logs (audit ZAP-02); without it the plain `?email=` form still works.
 */
function toFragment(event: FormEvent<HTMLFormElement>) {
  const form = event.currentTarget;
  const data = new FormData(form);
  const email = String(data.get('email') ?? '').trim();
  if (!email) return;
  event.preventDefault();
  const url = new URL(form.action);
  const template = data.get('template');
  if (template) url.searchParams.set('template', String(template));
  url.hash = new URLSearchParams({ email }).toString();
  window.location.assign(url.toString());
}

export function EmailCapture({
  signupUrl,
  tone = 'dark',
  template,
}: {
  signupUrl: string;
  tone?: 'dark' | 'light';
  /** Template id to start the store with (sent as `template`). */
  template?: string;
}) {
  const id = useId();
  const dark = tone === 'dark';
  return (
    <form
      action={signupUrl}
      method="get"
      onSubmit={toFragment}
      className={`flex w-full max-w-md flex-col gap-2 rounded-lg p-1.5 sm:flex-row ${
        dark
          ? 'bg-mk-surface-2 ring-1 ring-mk-line backdrop-blur-xl'
          : 'bg-mk-bg/85 shadow-[0_10px_30px_-12px_rgb(10_34_54/0.25)] ring-1 ring-mk-line backdrop-blur-xl'
      }`}
    >
      {template ? <input type="hidden" name="template" value={template} /> : null}
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <input
        id={id}
        name="email"
        type="email"
        autoComplete="email"
        placeholder="Enter your email"
        className={`min-w-0 flex-1 rounded-md bg-transparent px-4 py-3 text-[0.9375rem] outline-none focus-visible:ring-2 focus-visible:ring-azure-400 ${
          dark ? 'text-mk-fg placeholder:text-mk-muted' : 'text-mk-fg placeholder:text-mk-dim'
        }`}
      />
      <button
        type="submit"
        className="rounded-md bg-mk-action px-6 py-3 text-sm font-semibold whitespace-nowrap text-mk-on-action transition hover:bg-mk-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
      >
        Start free trial
      </button>
    </form>
  );
}
