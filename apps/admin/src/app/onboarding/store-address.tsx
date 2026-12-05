'use client';

import { type SubdomainCheck, suggestSubdomain } from '@repo/contracts';
import { useEffect, useState } from 'react';
import { controlClass, FieldShell, useField } from '@/components/form';
import { checkSubdomainAction } from './actions';

/** The latest answer, for the address it was asked about. */
type Answer = { address: string; result: SubdomainCheck | null };

/**
 * Store name and store address together: the address follows the name (as a clean slug) until the
 * merchant edits it, shows the platform domain as a fixed suffix, and is checked live.
 */
export function StoreNameAndAddress({ domain }: { domain: string }) {
  const nameField = useField('name');
  const addressField = useField('subdomain');
  const [name, setName] = useState(nameField.value ?? '');
  const [address, setAddress] = useState(addressField.value ?? '');
  // Once the merchant types their own address, the name stops overwriting it.
  const [edited, setEdited] = useState(Boolean(addressField.value));
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (address.length < 3) return;
    let live = true;
    const timer = setTimeout(() => {
      checkSubdomainAction(address)
        .then((result) => live && setAnswer({ address, result }))
        .catch(() => live && setAnswer({ address, result: null }));
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [address]);

  const checking = address.length >= 3 && answer?.address !== address;
  const result = !checking && address.length >= 3 ? (answer?.result ?? null) : null;
  const serverError = addressField.error;
  const message = checking
    ? { tone: 'muted', text: 'Checking…' }
    : result?.available
      ? { tone: 'ok', text: `${result.subdomain}.${domain} is available` }
      : result
        ? { tone: 'bad', text: result.reason ?? 'This address cannot be used' }
        : null;

  return (
    <>
      <FieldShell id={nameField.id} label="Store name" error={nameField.error}>
        <input
          id={nameField.id}
          name="name"
          required
          maxLength={100}
          autoComplete="organization"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!edited) setAddress(suggestSubdomain(e.target.value));
          }}
          aria-invalid={nameField.error ? true : undefined}
          className={controlClass}
        />
      </FieldShell>

      <FieldShell
        id={addressField.id}
        label="Store address"
        error={serverError}
        hint={
          message
            ? undefined
            : 'Letters, numbers and hyphens. This is permanent once the store is created.'
        }
      >
        <div
          className={`flex items-stretch overflow-hidden rounded-lg border bg-white shadow-xs transition focus-within:ring-4 ${
            serverError || message?.tone === 'bad'
              ? 'border-red-500 focus-within:ring-red-500/15'
              : 'border-slate-300 focus-within:border-indigo-500 focus-within:ring-indigo-500/15'
          }`}
        >
          <span className="hidden items-center border-r border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 sm:flex">
            https://
          </span>
          <input
            id={addressField.id}
            name="subdomain"
            required
            minLength={3}
            maxLength={40}
            pattern="[a-z0-9]([a-z0-9\-]*[a-z0-9])?"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={address}
            onChange={(e) => {
              setEdited(true);
              setAddress(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
            }}
            onBlur={() => {
              // An emptied address goes back to following the name.
              if (!address) {
                setEdited(false);
                setAddress(suggestSubdomain(name));
              }
            }}
            aria-invalid={serverError || message?.tone === 'bad' ? true : undefined}
            aria-describedby={`${addressField.id}-status`}
            placeholder="yourstore"
            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
          />
          <span className="flex items-center border-l border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
            .{domain}
          </span>
        </div>
        <p
          id={`${addressField.id}-status`}
          aria-live="polite"
          className={`min-h-5 text-xs leading-5 ${
            message?.tone === 'ok'
              ? 'text-emerald-700'
              : message?.tone === 'bad'
                ? 'text-red-600'
                : 'text-slate-500'
          }`}
        >
          {message && !serverError ? (
            <>
              {message.tone === 'ok' ? '✓ ' : null}
              {message.text}
            </>
          ) : null}
        </p>
      </FieldShell>
    </>
  );
}
