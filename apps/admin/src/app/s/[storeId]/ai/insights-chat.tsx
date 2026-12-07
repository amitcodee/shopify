'use client';

import type { AiChatMessage } from '@repo/contracts';
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { inputClass } from '@/components/ui';
import { aiInsightsAction } from './actions';

const STARTERS = [
  'How did my sales do in this period compared with the one before?',
  'Which products are not selling, and what should I do about them?',
  'Kaunse products ka stock khatam hone wala hai?',
  'Give me 5 ideas to increase my average order value.',
  'Which cities order the most?',
  'Mere best-selling products ke liye festive offer plan banao.',
];

const PERIODS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 365, label: 'Last 12 months' },
] as const;

/** **bold** inside a line, as React nodes (no HTML is ever injected). */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={i} className="font-semibold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** The assistant's plain-text answer: paragraphs and "•" / "-" / "1." lists. */
function Answer({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        const lines = block.split('\n').filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([•\-*]|\d+[.)])\s+/.test(l));
        if (isList) {
          return (
            <ul key={i} className="space-y-1.5">
              {lines.map((line, j) => (
                <li key={j} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[3px] text-indigo-500">
                    •
                  </span>
                  <span>{inline(line.replace(/^\s*([•\-*]|\d+[.)])\s+/, ''))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 ? <br /> : null}
                {inline(line.replace(/^#{1,6}\s+/, ''))}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function InsightsChat({
  storeId,
  storeName,
  model,
}: {
  storeId: string;
  storeName: string;
  model: string;
}) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [days, setDays] = useState<number>(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    const next = [...messages, { role: 'user' as const, content: text.slice(0, 6000) }].slice(-24);
    setMessages(next);
    setInput('');
    setSuggestions([]);
    setError(null);
    setBusy(true);
    const result = await aiInsightsAction(storeId, next, days);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessages([...next, { role: 'assistant', content: result.data.reply.slice(0, 6000) }]);
    setSuggestions(result.data.suggestions);
  };

  return (
    <div className="flex min-h-[calc(100vh-14rem)] flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
        <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Icon name="sparkles" className="h-4 w-4 text-indigo-600" />
          {model}
        </span>
        <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
          Period
          <select
            className={`${inputClass} py-1.5`}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            disabled={busy}
          >
            {PERIODS.map((p) => (
              <option key={p.days} value={p.days}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {messages.length ? (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setSuggestions([]);
              setError(null);
            }}
            disabled={busy}
            className="text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            New chat
          </button>
        ) : null}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6" aria-live="polite">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-2xl py-6 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              What would you like to know about {storeName}?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Ask in English, Hindi or Hinglish. Answers use your products, stock, orders and
              customers (test payments left out).
            </p>
            <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void ask(s)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[80%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-sm whitespace-pre-wrap text-white">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <Icon name="sparkles" className="h-4 w-4" />
              </span>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 ring-1 ring-slate-900/5">
                <Answer text={m.content} />
              </div>
            </div>
          ),
        )}
        {busy ? (
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100">
              <Icon name="sparkles" className="h-4 w-4 animate-pulse text-indigo-600" />
            </span>
            Looking at your store…
          </div>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
          >
            {error}
          </p>
        ) : null}
        <div ref={end} />
      </div>

      <div className="border-t border-slate-100 p-4">
        {suggestions.length ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void ask(s)}
                disabled={busy}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-800"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor="insights-input" className="sr-only">
            Ask about your store
          </label>
          <textarea
            id="insights-input"
            rows={1}
            maxLength={6000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void ask(input);
              }
            }}
            placeholder="Ask anything… e.g. “Is week ki sales pichhle week se kam kyun hai?”"
            className={`${inputClass} max-h-40 min-h-11 flex-1 resize-y`}
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="h-11 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-40"
          >
            Ask
          </button>
        </form>
        <p className="mt-2 text-xs text-slate-400">
          AI can make mistakes. Check important numbers in Analytics and Orders.
        </p>
      </div>
    </div>
  );
}
