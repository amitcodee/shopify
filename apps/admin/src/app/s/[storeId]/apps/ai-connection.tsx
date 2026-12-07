'use client';

import { type AiConnection, aiProvider } from '@repo/contracts';
import { useState } from 'react';
import { Icon } from '@/components/icons';
import { Alert, Badge, buttonClass, formatDateTime } from '@/components/ui';
import { disconnectAiAction } from '../ai/actions';

/**
 * The store's own AI model: what is connected, or a call to set it up. Set-up and changes run in
 * the step-by-step AiSetupWizard.
 */
export function AiConnectionCard({
  storeId,
  connection,
  canEdit,
  onSetup,
  onDisconnected,
}: {
  storeId: string;
  connection: AiConnection | null;
  canEdit: boolean;
  onSetup: () => void;
  onDisconnected: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const info = connection ? aiProvider(connection.provider) : null;

  const remove = async () => {
    setBusy(true);
    setError(null);
    const result = await disconnectAiAction(storeId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onDisconnected();
  };

  return (
    <section
      aria-labelledby="ai-model-heading"
      className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-card"
    >
      <div className="flex flex-wrap items-start gap-4 bg-gradient-to-r from-indigo-50 via-violet-50 to-white p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
          <Icon name="sparkles" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="ai-model-heading" className="font-semibold text-slate-900">
              Your AI model
            </h2>
            {connection ? (
              <Badge tone="green">Connected</Badge>
            ) : (
              <Badge tone="gray">Not connected</Badge>
            )}
          </div>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            The AI design and AI insights apps run on your own AI account: ChatGPT, Claude, Gemini,
            Groq and more. You pay the provider directly for what you use; your key is stored
            encrypted and never shown again.
          </p>
          {connection && info ? (
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-slate-500">Provider</dt>
                <dd className="font-medium text-slate-900">
                  {info.name} ({info.company})
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-slate-500">Model</dt>
                <dd className="font-mono text-[13px] font-medium text-slate-900">
                  {connection.model}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-slate-500">Key</dt>
                <dd className="font-mono text-[13px] text-slate-700">{connection.keyHint}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-slate-500">Checked</dt>
                <dd className="text-slate-700">{formatDateTime(connection.verifiedAt)}</dd>
              </div>
            </dl>
          ) : null}
        </div>
        {connection && canEdit ? (
          <div className="flex gap-2">
            <button type="button" className={buttonClass('secondary', 'sm')} onClick={onSetup}>
              Change
            </button>
            <button
              type="button"
              disabled={busy}
              className={buttonClass('ghost', 'sm')}
              onClick={() => void remove()}
            >
              {busy ? 'Disconnecting…' : 'Disconnect'}
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="px-5 pt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {!connection ? (
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-slate-600">
            {['Choose a provider', 'Paste your key', 'Pick a model', 'Turn on apps'].map(
              (label, i, all) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                    {i + 1}
                  </span>
                  {label}
                  {i < all.length - 1 ? (
                    <span aria-hidden className="hidden h-px w-5 bg-slate-200 sm:block" />
                  ) : null}
                </li>
              ),
            )}
          </ol>
          {canEdit ? (
            <button type="button" onClick={onSetup} className={buttonClass('primary', 'md')}>
              <Icon name="sparkles" className="-ml-0.5 h-4 w-4" />
              Set up AI
            </button>
          ) : (
            <p className="text-sm text-slate-500">Ask the store owner to connect an AI model.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
