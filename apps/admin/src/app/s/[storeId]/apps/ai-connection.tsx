'use client';

import { AI_PROVIDERS, type AiConnection, type AiProviderId, aiProvider } from '@repo/contracts';
import { useId, useState } from 'react';
import { Icon } from '@/components/icons';
import { Alert, Badge, buttonClass, formatDateTime, inputClass } from '@/components/ui';
import { aiModelsAction, connectAiAction, disconnectAiAction } from '../ai/actions';

/**
 * The store's own AI model: pick a provider, paste its API key, load the models the key can use
 * and pick one. The key goes straight to the API (encrypted there) and is never shown again.
 */
export function AiConnectionCard({
  storeId,
  initial,
  canEdit,
  onChange,
}: {
  storeId: string;
  initial: AiConnection | null;
  canEdit: boolean;
  onChange: (connection: AiConnection | null) => void;
}) {
  const [connection, setConnection] = useState(initial);
  const [editing, setEditing] = useState(initial === null);
  const [provider, setProvider] = useState<AiProviderId>(initial?.provider ?? 'openai');
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState<string[] | null>(null);
  const [model, setModel] = useState(initial?.model ?? '');
  const [busy, setBusy] = useState<'models' | 'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const keyId = useId();
  const modelId = useId();
  const listId = useId();
  const info = aiProvider(provider)!;
  // The saved key can be reused while the provider stays the same.
  const keySaved = connection?.provider === provider;

  const loadModels = async () => {
    setBusy('models');
    setError(null);
    const result = await aiModelsAction(storeId, provider, apiKey);
    setBusy(null);
    if (!result.ok) {
      setModels(null);
      setError(result.error);
      return;
    }
    setModels(result.data);
    if (!result.data.includes(model)) setModel(result.data[0] ?? '');
  };

  const save = async () => {
    setBusy('save');
    setError(null);
    const result = await connectAiAction(storeId, {
      provider,
      model: model.trim(),
      apiKey: apiKey.trim() || undefined,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConnection(result.data);
    onChange(result.data);
    setApiKey('');
    setEditing(false);
    setSaved(`${info.name} connected with ${result.data.model}.`);
  };

  const remove = async () => {
    setBusy('remove');
    setError(null);
    const result = await disconnectAiAction(storeId);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConnection(null);
    onChange(null);
    setEditing(true);
    setModels(null);
    setModel('');
    setSaved('AI model disconnected. The AI apps are off.');
  };

  const connectedInfo = connection ? aiProvider(connection.provider) : null;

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
          {connection && connectedInfo && !editing ? (
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-slate-500">Provider</dt>
                <dd className="font-medium text-slate-900">
                  {connectedInfo.name} ({connectedInfo.company})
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
        {connection && !editing && canEdit ? (
          <div className="flex gap-2">
            <button
              type="button"
              className={buttonClass('secondary', 'sm')}
              onClick={() => {
                setEditing(true);
                setSaved(null);
                setProvider(connection.provider);
                setModel(connection.model);
              }}
            >
              Change
            </button>
            <button
              type="button"
              disabled={busy !== null}
              className={buttonClass('ghost', 'sm')}
              onClick={() => void remove()}
            >
              {busy === 'remove' ? 'Disconnecting…' : 'Disconnect'}
            </button>
          </div>
        ) : null}
      </div>

      <div className="space-y-4 p-5 pt-4">
        {saved ? <Alert tone="success">{saved}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        {editing && !canEdit ? (
          <p className="text-sm text-slate-500">Ask the store owner to connect an AI model.</p>
        ) : null}
        {editing && canEdit ? (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-slate-700">
                1. Choose a provider
              </legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {AI_PROVIDERS.map((p) => {
                  const active = p.id === provider;
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer flex-col rounded-lg border p-3 text-sm transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="ai-provider"
                          className="h-3.5 w-3.5"
                          checked={active}
                          onChange={() => {
                            setProvider(p.id);
                            setModels(null);
                            setModel(connection?.provider === p.id ? connection.model : '');
                            setError(null);
                          }}
                        />
                        <span className="font-semibold text-slate-900">{p.name}</span>
                        <span className="text-xs text-slate-400">{p.company}</span>
                      </span>
                      <span className="mt-1 text-xs leading-5 text-slate-500">{p.note}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <label htmlFor={keyId} className="mb-1 block text-sm font-medium text-slate-700">
                  2. {info.name} API key
                </label>
                <div className="flex gap-2">
                  <input
                    id={keyId}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    className={`${inputClass} w-full font-mono`}
                    placeholder={
                      keySaved
                        ? `Saved key ${connection.keyHint} (paste to replace)`
                        : info.keyPlaceholder
                    }
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setModels(null);
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy !== null || (!apiKey.trim() && !keySaved)}
                    onClick={() => void loadModels()}
                    className={`${buttonClass('secondary', 'md')} shrink-0`}
                  >
                    {busy === 'models' ? 'Checking…' : 'Check key'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Create a key at{' '}
                  <a
                    href={info.keyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-indigo-700 underline-offset-2 hover:underline"
                  >
                    {new URL(info.keyUrl).hostname}
                  </a>
                  . Checking it loads the models it can use.
                </p>
              </div>
              <div>
                <label htmlFor={modelId} className="mb-1 block text-sm font-medium text-slate-700">
                  3. Model{models ? ` (${models.length} available)` : ''}
                </label>
                <input
                  id={modelId}
                  list={listId}
                  className={`${inputClass} w-full font-mono`}
                  placeholder={info.suggestedModels[0]}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={!models && !keySaved}
                />
                <datalist id={listId}>
                  {(models ?? info.suggestedModels).map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
                <p className="mt-1 text-xs text-slate-500">
                  {models
                    ? 'Type to search the list. Pick a model that reads images if you want to use photos.'
                    : 'Check the key first to see its models.'}{' '}
                  Suggested: {info.suggestedModels.slice(0, 3).join(', ')}.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy !== null || !model.trim() || (!apiKey.trim() && !keySaved)}
                onClick={() => void save()}
                className={buttonClass('primary', 'md')}
              >
                {busy === 'save' ? 'Connecting…' : connection ? 'Save changes' : 'Connect model'}
              </button>
              {connection ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setError(null);
                    setApiKey('');
                  }}
                  className={buttonClass('secondary', 'md')}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
