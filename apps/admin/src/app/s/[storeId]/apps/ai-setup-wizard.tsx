'use client';

import { AI_PROVIDERS, type AiConnection, type AiProviderId, aiProvider } from '@repo/contracts';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/icons';
import { Alert, buttonClass, inputClass } from '@/components/ui';
import { aiModelsAction, connectAiAction } from '../ai/actions';

export type AiAppId = 'aiDesign' | 'aiInsights';

const STEPS = ['Provider', 'API key', 'Model', 'Apps'] as const;

const AI_APPS: { id: AiAppId; name: string; body: string; icon: IconName }[] = [
  {
    id: 'aiDesign',
    name: 'AI design',
    body: 'Describe a change (“make the hero darker, add a sale banner”) and the theme editor does it.',
    icon: 'sparkles',
  },
  {
    id: 'aiInsights',
    name: 'AI insights',
    body: 'Ask about your sales in plain words, and get AI writing tools in the product editor.',
    icon: 'chart',
  },
];

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Setup progress">
      {STEPS.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span className="flex items-center gap-2">
              <span
                aria-current={current ? 'step' : undefined}
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition ${
                  done
                    ? 'bg-emerald-500 text-white'
                    : current
                      ? 'bg-slate-900 text-white ring-4 ring-slate-900/10'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {done ? <Icon name="checkCircle" className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={`hidden text-[13px] font-medium sm:inline ${
                  current ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
                {label}
              </span>
            </span>
            {i < STEPS.length - 1 ? (
              <span
                aria-hidden
                className={`h-px flex-1 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ProviderMark({ name, active }: { name: string; active: boolean }) {
  return (
    <span
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold ${
        active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
      }`}
    >
      {name.charAt(0)}
    </span>
  );
}

/**
 * Guided set-up of the store's own AI model: provider → key → model → which AI apps to turn on.
 * The key goes straight to the API (encrypted there) and is never shown again.
 */
export function AiSetupWizard({
  storeId,
  connection,
  startWith,
  onConnected,
  onFinish,
  onClose,
}: {
  storeId: string;
  connection: AiConnection | null;
  /** App the merchant was turning on when the wizard opened; pre-ticked on the last step. */
  startWith: AiAppId | null;
  onConnected: (connection: AiConnection) => void;
  /** Turns the chosen apps on; resolves false (and shows its own error) if saving failed. */
  onFinish: (apps: AiAppId[]) => Promise<boolean>;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [provider, setProvider] = useState<AiProviderId>(connection?.provider ?? 'openai');
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState<string[] | null>(null);
  const [model, setModel] = useState(connection?.model ?? '');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<'models' | 'save' | 'finish' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<AiAppId[]>(
    startWith ? [startWith] : ['aiDesign', 'aiInsights'],
  );
  const keyId = useId();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const info = aiProvider(provider)!;
  const keySaved = connection?.provider === provider;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && busy === null) onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [busy, onClose]);

  const shown = useMemo(() => {
    const list = models ?? info.suggestedModels;
    const q = query.trim().toLowerCase();
    const filtered = q ? list.filter((m) => m.toLowerCase().includes(q)) : list;
    // Suggested models first, in the provider's order.
    const rank = (m: string) => {
      const i = info.suggestedModels.indexOf(m);
      return i === -1 ? 999 : i;
    };
    return [...filtered].sort((a, b) => rank(a) - rank(b)).slice(0, 60);
  }, [models, query, info]);

  const checkKey = async () => {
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
    const preferred = info.suggestedModels.find((m) => result.data.includes(m));
    if (!result.data.includes(model)) setModel(preferred ?? result.data[0] ?? '');
    setQuery('');
    setStep(2);
  };

  const connect = async () => {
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
    setApiKey('');
    onConnected(result.data);
    setStep(3);
  };

  const finish = async () => {
    setBusy('finish');
    const ok = chosen.length === 0 || (await onFinish(chosen));
    setBusy(null);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl outline-none sm:rounded-2xl"
      >
        <header className="border-b border-slate-100 px-5 pt-5 pb-4 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                <Icon name="sparkles" className="h-5 w-5" />
              </span>
              <div>
                <h2 id={titleId} className="text-base font-semibold text-slate-900">
                  {connection && step < 3 ? 'Change your AI model' : 'Set up AI for your store'}
                </h2>
                <p className="text-[13px] text-slate-500">
                  About 2 minutes. You pay the provider directly for what you use.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy !== null}
              aria-label="Close"
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              ✕
            </button>
          </div>
          <div className="mt-5">
            <Stepper step={step} />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {error ? (
            <div className="mb-4">
              <Alert tone="error">{error}</Alert>
            </div>
          ) : null}

          {step === 0 ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-semibold text-slate-900">
                  Choose your AI provider
                </h3>
                <p className="mt-1 text-[13px] text-slate-500">
                  Already pay for one? Use it. New to this? Gemini and Groq have free tiers.
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {AI_PROVIDERS.map((p) => {
                  const active = p.id === provider;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setProvider(p.id);
                        setModels(null);
                        setModel(connection?.provider === p.id ? connection.model : '');
                        setError(null);
                      }}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                      }`}
                    >
                      <ProviderMark name={p.name} active={active} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          {p.name}
                          <span
                            className={`text-xs font-normal ${active ? 'text-slate-300' : 'text-slate-400'}`}
                          >
                            {p.company}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 block text-xs leading-5 ${active ? 'text-slate-300' : 'text-slate-500'}`}
                        >
                          {p.note}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_15rem]">
              <div className="space-y-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900">
                    Paste your {info.name} API key
                  </h3>
                  <p className="mt-1 text-[13px] text-slate-500">
                    We check it with {info.company} right away and store it encrypted. Nobody can
                    see it again, including you.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor={keyId}
                    className="mb-1.5 block text-[13px] font-medium text-slate-800"
                  >
                    API key
                  </label>
                  <input
                    id={keyId}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                    className={`${inputClass} w-full py-2.5 font-mono`}
                    placeholder={
                      keySaved
                        ? `Saved key ${connection.keyHint}: leave empty to keep it`
                        : info.keyPlaceholder
                    }
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (apiKey.trim() || keySaved)) void checkKey();
                    }}
                  />
                </div>
              </div>
              <aside className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
                <p className="text-[13px] font-semibold text-slate-900">Get a key</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[13px] leading-5 text-slate-600">
                  <li>
                    Open{' '}
                    <a
                      href={info.keyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-slate-900 underline underline-offset-2"
                    >
                      {new URL(info.keyUrl).hostname}
                    </a>{' '}
                    and sign in.
                  </li>
                  <li>Create a new API key.</li>
                  <li>Copy it and paste it here.</li>
                </ol>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Tip: set a monthly spending limit at {info.company} so costs never surprise you.
                </p>
              </aside>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-semibold text-slate-900">Pick a model</h3>
                <p className="mt-1 text-[13px] text-slate-500">
                  {models
                    ? `Your key can use ${models.length} models. The recommended ones are first.`
                    : 'Suggested models for this provider.'}{' '}
                  Pick one that reads images if you want to send photos.
                </p>
              </div>
              <input
                type="search"
                className={`${inputClass} w-full`}
                placeholder="Search models"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div
                role="listbox"
                aria-label="Models"
                className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-1.5"
              >
                {shown.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-slate-500">
                    No model matches. Type its exact name below.
                  </p>
                ) : null}
                {shown.map((m) => {
                  const active = m === model;
                  const recommended = info.suggestedModels.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => setModel(m)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                        active ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-mono text-[13px]">{m}</span>
                      {recommended ? (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            active ? 'bg-white/15 text-white' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          Recommended
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <label className="block text-[13px] text-slate-500">
                Or type a model name
                <input
                  className={`${inputClass} mt-1 w-full font-mono`}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </label>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
                <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="text-sm">
                  <p className="font-semibold text-emerald-900">{info.name} is connected</p>
                  <p className="text-[13px] text-emerald-800">
                    Model <span className="font-mono">{model}</span>. You can change it any time.
                  </p>
                </div>
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-slate-900">Turn on your AI apps</h3>
                <p className="mt-1 text-[13px] text-slate-500">
                  Both use the model you just connected.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {AI_APPS.map((app) => {
                  const on = chosen.includes(app.id);
                  return (
                    <label
                      key={app.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                        on
                          ? 'border-slate-900 ring-1 ring-slate-900'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 rounded border-slate-300"
                        checked={on}
                        onChange={(e) =>
                          setChosen((c) =>
                            e.target.checked ? [...c, app.id] : c.filter((x) => x !== app.id),
                          )
                        }
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Icon name={app.icon} className="h-4 w-4 text-violet-600" />
                          {app.name}
                        </span>
                        <span className="mt-1 block text-[13px] leading-5 text-slate-500">
                          {app.body}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
          {step > 0 && step < 3 ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setError(null);
                setStep(step - 1);
              }}
              className={buttonClass('secondary', 'md')}
            >
              Back
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              Step {step + 1} of {STEPS.length}
            </span>
          )}
          {step === 0 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className={buttonClass('primary', 'md')}
            >
              Continue with {info.name}
            </button>
          ) : null}
          {step === 1 ? (
            <button
              type="button"
              disabled={busy !== null || (!apiKey.trim() && !keySaved)}
              onClick={() => void checkKey()}
              className={buttonClass('primary', 'md')}
            >
              {busy === 'models' ? 'Checking key…' : 'Check key'}
            </button>
          ) : null}
          {step === 2 ? (
            <button
              type="button"
              disabled={busy !== null || !model.trim()}
              onClick={() => void connect()}
              className={buttonClass('primary', 'md')}
            >
              {busy === 'save' ? 'Connecting…' : 'Connect model'}
            </button>
          ) : null}
          {step === 3 ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void finish()}
              className={buttonClass('primary', 'md')}
            >
              {busy === 'finish'
                ? 'Turning on…'
                : chosen.length
                  ? `Turn on ${chosen.length === 2 ? 'both apps' : 'and finish'}`
                  : 'Finish'}
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
