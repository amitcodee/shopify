'use client';

import type { CourierLink, CourierProvider, CourierSecret } from '@repo/contracts';
import { useState, useTransition } from 'react';
import { CopyButton } from '@/components/copy-button';
import { buttonClass } from '@/components/ui';
import { connectCourierAction, rotateCourierTokenAction } from './actions';

function Row({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code
          className={`min-w-0 flex-1 rounded-md bg-slate-50 px-2.5 py-1.5 text-xs break-all text-slate-800 ring-1 ring-slate-200 ring-inset ${mono ? 'font-mono' : ''}`}
        >
          {value}
        </code>
        <CopyButton value={value} label={label} />
      </div>
    </div>
  );
}

/**
 * The webhook address and token of one courier link. The token is readable only right after it
 * is made, so it lives in this component until the merchant leaves the page.
 */
export function SecretPanel({
  storeId,
  provider,
  link,
  canEdit,
  connectLabel,
}: {
  storeId: string;
  provider: CourierProvider;
  link: CourierLink | null;
  canEdit: boolean;
  connectLabel: string;
}) {
  const [secret, setSecret] = useState<CourierSecret | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const current = secret?.link ?? link;

  const run = (job: () => ReturnType<typeof connectCourierAction>) =>
    start(async () => {
      setError(null);
      const result = await job();
      if (result.ok) setSecret(result.data);
      else setError(result.error);
    });

  if (!current) {
    return (
      <div>
        {canEdit ? (
          <button
            type="button"
            disabled={pending}
            className={buttonClass('primary')}
            onClick={() => run(() => connectCourierAction(storeId, provider))}
          >
            {pending ? 'Setting up…' : connectLabel}
          </button>
        ) : (
          <p className="text-sm text-slate-600">Ask a store owner or admin to set this up.</p>
        )}
        {error ? (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Row label="Webhook URL" value={current.webhookUrl} />
      {secret ? (
        <>
          <Row label="Token" value={secret.token} />
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Copy the token now. For safety it is not shown again; you can always make a new one.
          </p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Token in use ends with{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
              …{current.tokenHint}
            </code>
            . It is hidden for safety.
          </p>
          {canEdit ? (
            <button
              type="button"
              disabled={pending}
              className={buttonClass('secondary')}
              onClick={() => run(() => rotateCourierTokenAction(storeId, current.id))}
            >
              {pending ? 'Making…' : 'Make a new token'}
            </button>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
