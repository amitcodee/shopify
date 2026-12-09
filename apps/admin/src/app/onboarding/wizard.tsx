'use client';

import {
  ONBOARDING_CHANNELS,
  ONBOARDING_SOURCES,
  ONBOARDING_STAGES,
  SUPPORTED_CURRENCIES,
  THEME_INDUSTRIES,
} from '@repo/contracts';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { controlClass, useField } from '@/components/form';
import { Icon } from '@/components/icons';
import { StoreNameAndAddress } from './store-address';

const CHAPTERS = [
  { title: 'Your store', kicker: 'Name and address' },
  { title: 'How you found us', kicker: 'Optional' },
  { title: 'What you sell', kicker: 'Picks your starting design' },
  { title: 'Your business', kicker: 'Optional' },
  { title: 'Where you sell', kicker: 'Optional' },
  { title: 'Contact & currency', kicker: 'How customers reach you' },
  { title: 'Ready', kicker: 'Open your store' },
] as const;

/**
 * Store setup as a short book: one question per chapter, with a chapter list beside it. Every
 * chapter stays mounted inside one form (only the current one is shown), so the final submit
 * sends every answer, and the browser's Back button steps back a chapter.
 */
export function OnboardingWizard({
  domain,
  email,
  startIndustry,
  startTemplateName,
  trialDays,
}: {
  domain: string;
  email: string;
  startIndustry: string;
  startTemplateName: string | null;
  /** Free days on the default plan (0 = no trial). */
  trialDays: number;
}) {
  // The chapter lives in the URL (?step=2), so the browser's Back and Forward turn the pages.
  // A chapter is only shown once reached, so a reload or a pasted link cannot skip questions.
  const urlStep = Number(useSearchParams().get('step')) || 0;
  const [reached, setReached] = useState(0);
  const step = Math.max(0, Math.min(urlStep, reached, CHAPTERS.length - 1));
  const [heardFrom, setHeardFrom] = useState('');
  const [industry, setIndustry] = useState(startIndustry);
  const [stage, setStage] = useState('');
  const [channels, setChannels] = useState<string[]>([]);
  // A failed create lands back on the last chapter: point at the question that needs fixing.
  const nameError = useField('name').error;
  const addressError = useField('subdomain').error;
  const emailError = useField('contactEmail').error;
  const fix = nameError
    ? { message: nameError, chapter: 0 }
    : addressError
      ? { message: addressError, chapter: 0 }
      : emailError
        ? { message: emailError, chapter: 5 }
        : null;
  const last = CHAPTERS.length - 1;

  const go = (next: number) => {
    const to = Math.max(0, Math.min(last, next));
    if (to === step) return;
    setReached((r) => Math.max(r, to));
    window.history.pushState(null, '', to === 0 ? '?' : `?step=${to}`);
    // Focus the new chapter's heading for keyboard and screen reader users.
    requestAnimationFrame(() => chapterEl(to)?.querySelector('h2')?.focus());
  };

  /** Checks the current chapter's own fields before moving on. */
  const forward = () => {
    const page = chapterEl(step);
    const fields = page ? [...page.querySelectorAll<HTMLInputElement>('input, select')] : [];
    if (fields.every((f) => f.reportValidity())) go(step + 1);
  };
  const choose = (set: (v: string) => void, value: string) => {
    set(value);
    setTimeout(() => go(step + 1), 180);
  };

  const industryLabel = THEME_INDUSTRIES.find((i) => i.id === industry)?.label ?? 'Something else';

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[18rem_1fr]">
      {/* Chapter list */}
      <aside className="hidden border-r border-slate-200 bg-white/70 px-6 py-10 lg:block">
        <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
          Setting up your store
        </p>
        <ol className="mt-6 space-y-1">
          {CHAPTERS.map((c, i) => (
            <li key={c.title}>
              <button
                type="button"
                disabled={i > step}
                onClick={() => go(i)}
                aria-current={i === step ? 'step' : undefined}
                className={`flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition ${
                  i === step ? 'bg-indigo-50' : i < step ? 'hover:bg-slate-50' : 'opacity-50'
                }`}
              >
                <span
                  className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    i < step
                      ? 'bg-indigo-600 text-white'
                      : i === step
                        ? 'bg-white text-indigo-700 ring-2 ring-indigo-600'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {i < step ? <Icon name="check" className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span>
                  <span className="block text-sm font-medium text-slate-900">{c.title}</span>
                  <span className="block text-xs text-slate-500">{c.kicker}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 lg:py-14">
        {/* Progress (phones see this instead of the chapter list) */}
        <div className="mx-auto w-full max-w-xl">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Chapter {step + 1} of {CHAPTERS.length}
            </span>
            <span className="lg:hidden">{CHAPTERS[step]!.title}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${((step + 1) / CHAPTERS.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="mx-auto mt-10 w-full max-w-xl">
          <Page index={0} step={step} onNext={forward}>
            <Heading
              title="Let's name your store"
              text="This is the name shoppers see. The address is where they find you; it is permanent, everything else can change later."
            />
            <div className="mt-8 space-y-4">
              <StoreNameAndAddress domain={domain} />
            </div>
          </Page>

          <Page index={1} step={step} onNext={forward}>
            <Heading title="How did you hear about MakeeShop?" text="Pick one. It helps us grow." />
            <input type="hidden" name="heardFrom" value={heardFrom} />
            <Choices
              columns={2}
              value={heardFrom}
              options={ONBOARDING_SOURCES.map((s) => ({ value: s.id, label: s.label }))}
              onPick={(v) => choose(setHeardFrom, v)}
            />
          </Page>

          <Page index={2} step={step} onNext={forward}>
            <Heading
              title="What will you sell?"
              text={
                startTemplateName
                  ? `We'll start with the “${startTemplateName}” design you picked if it matches. You can change it anytime.`
                  : "We'll start your storefront with a design made for it. You can change it anytime."
              }
            />
            <input type="hidden" name="industry" value={industry} />
            <Choices
              columns={2}
              value={industry}
              options={[
                ...THEME_INDUSTRIES.map((i) => ({ value: i.id, label: i.label })),
                { value: '', label: 'Something else' },
              ]}
              onPick={(v) => choose(setIndustry, v)}
            />
          </Page>

          <Page index={3} step={step} onNext={forward}>
            <Heading
              title="Where are you in your business?"
              text="So we can suggest the right next steps."
            />
            <input type="hidden" name="stage" value={stage} />
            <Choices
              columns={1}
              value={stage}
              options={ONBOARDING_STAGES.map((s) => ({
                value: s.id,
                label: s.label,
                text: s.text,
              }))}
              onPick={(v) => choose(setStage, v)}
            />
          </Page>

          <Page index={4} step={step} onNext={forward}>
            <Heading title="Where do you sell today?" text="Pick all that apply." />
            {channels.map((c) => (
              <input key={c} type="hidden" name="channels" value={c} />
            ))}
            <div className="mt-8 grid gap-2 sm:grid-cols-2">
              {ONBOARDING_CHANNELS.map((c) => {
                const on = channels.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setChannels((list) =>
                        c.id === 'none'
                          ? on
                            ? []
                            : ['none']
                          : on
                            ? list.filter((x) => x !== c.id)
                            : [...list.filter((x) => x !== 'none'), c.id],
                      )
                    }
                    className={choiceClass(on)}
                  >
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded border ${
                        on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'
                      }`}
                    >
                      {on ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
                    </span>
                    {c.label}
                  </button>
                );
              })}
            </div>
          </Page>

          <Page index={5} step={step} onNext={forward}>
            <Heading
              title="How can customers reach you?"
              text="Order emails go to this address, and shoppers see it on your store."
            />
            <div className="mt-8 space-y-4">
              <div>
                <label
                  htmlFor="contactEmail"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Contact email
                </label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  required
                  defaultValue={email}
                  className={controlClass}
                />
              </div>
              <div>
                <label
                  htmlFor="currency"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Store currency
                </label>
                <select id="currency" name="currency" defaultValue="INR" className={controlClass}>
                  {SUPPORTED_CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500">
                  Prices and orders use this currency. You can show other currencies to shoppers
                  later.
                </p>
              </div>
            </div>
          </Page>

          <Page index={6} step={step}>
            <Heading
              title="Your store is ready to open"
              text={`We'll set up your storefront, pages and checkout.${trialDays > 0 ? ` Your ${trialDays}-day free trial starts now; no card needed.` : ''}`}
            />
            {fix ? (
              <div role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-800">
                {fix.message}{' '}
                <button
                  type="button"
                  onClick={() => go(fix.chapter)}
                  className="font-semibold underline"
                >
                  Change it
                </button>
              </div>
            ) : null}
            <dl className="mt-8 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              <Summary label="Selling" value={industryLabel} onEdit={() => go(2)} />
              <Summary
                label="Business"
                value={ONBOARDING_STAGES.find((s) => s.id === stage)?.label ?? 'Not answered'}
                onEdit={() => go(3)}
              />
              <Summary
                label="Sells on"
                value={
                  channels.length
                    ? channels
                        .map((c) => ONBOARDING_CHANNELS.find((x) => x.id === c)?.label)
                        .join(', ')
                    : 'Not answered'
                }
                onEdit={() => go(4)}
              />
            </dl>
            <CreateButton />
          </Page>
        </div>

        {/* Navigation */}
        {step < last ? (
          <div className="mx-auto mt-10 flex w-full max-w-xl items-center gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => window.history.back()}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                ← Back
              </button>
            ) : null}
            <span className="flex-1" />
            {CHAPTERS[step]!.kicker === 'Optional' ? (
              <button
                type="button"
                onClick={() => go(step + 1)}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100"
              >
                Skip
              </button>
            ) : null}
            <button
              type="button"
              onClick={forward}
              className="rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-700"
            >
              Continue →
            </button>
          </div>
        ) : (
          <div className="mx-auto mt-6 w-full max-w-xl">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              ← Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const chapterEl = (index: number) => document.getElementById(`chapter-${index}`);

function Page({
  index,
  step,
  onNext,
  children,
}: {
  index: number;
  step: number;
  onNext?: () => void;
  children: ReactNode;
}) {
  const active = index === step;
  return (
    <section
      id={`chapter-${index}`}
      hidden={!active}
      aria-hidden={!active}
      // Enter in a text field moves on (only the last chapter submits the form).
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onNext && (e.target as HTMLElement).tagName === 'INPUT') {
          e.preventDefault();
          onNext();
        }
      }}
      className={active ? 'animate-[chapter_420ms_cubic-bezier(.2,.8,.2,1)]' : undefined}
    >
      {children}
    </section>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <header>
      <h2
        tabIndex={-1}
        className="text-3xl font-semibold tracking-tight text-slate-900 outline-none sm:text-4xl"
      >
        {title}
      </h2>
      <p className="mt-3 text-base leading-7 text-slate-500">{text}</p>
    </header>
  );
}

const choiceClass = (on: boolean) =>
  `flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition ${
    on
      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-600/20'
      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:shadow-sm'
  }`;

function Choices({
  value,
  options,
  columns,
  onPick,
}: {
  value: string;
  options: { value: string; label: string; text?: string }[];
  columns: 1 | 2;
  onPick: (value: string) => void;
}) {
  return (
    <div role="radiogroup" className={`mt-8 grid gap-2 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value || 'other'}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.value)}
            className={choiceClass(on)}
          >
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full border ${
                on ? 'border-indigo-600' : 'border-slate-300'
              }`}
            >
              {on ? <span className="size-2.5 rounded-full bg-indigo-600" /> : null}
            </span>
            <span>
              <span className="block">{o.label}</span>
              {o.text ? (
                <span className="mt-0.5 block text-xs font-normal text-slate-500">{o.text}</span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Summary({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-4 px-4 py-3">
      <dt className="w-24 shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{value}</dd>
      <button
        type="button"
        onClick={onEdit}
        className="text-xs font-medium text-indigo-700 hover:underline"
      >
        Change
      </button>
    </div>
  );
}

function CreateButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
    >
      {pending ? 'Creating your store…' : 'Create my store'}
      {pending ? null : <Icon name="arrowRight" className="h-5 w-5" />}
    </button>
  );
}
