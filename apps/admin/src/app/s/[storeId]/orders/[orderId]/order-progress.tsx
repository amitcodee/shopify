'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { buttonClass, Card } from '@/components/ui';
import type { FormState } from '@/lib/form';

export interface ProgressStep {
  label: string;
  /** When it happened, already formatted; empty while it has not. */
  when?: string | null;
  done: boolean;
}

export interface ProgressAction {
  label: string;
  primary: boolean;
  action: (state: FormState) => Promise<FormState>;
}

function StepButton({ label, primary }: { label: string; primary: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass(primary ? 'primary' : 'secondary', 'sm')}
    >
      {pending ? 'Saving…' : label}
    </button>
  );
}

function StepAction({ item }: { item: ProgressAction }) {
  const [state, formAction] = useActionState(item.action, undefined);
  return (
    <form action={formAction} className="inline-flex flex-col gap-1">
      <StepButton label={item.label} primary={item.primary} />
      {state?.error ? (
        <span role="alert" className="text-xs text-red-600">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

/** Where the order is on its way to the customer, with the button for the next step. */
export function OrderProgress({
  steps,
  actions,
  note,
  problem,
}: {
  steps: ProgressStep[];
  actions: ProgressAction[];
  note?: string | null;
  problem?: string | null;
}) {
  const current = steps.findLastIndex((s) => s.done);
  return (
    <Card title="Order progress">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-0">
        {steps.map((step, index) => (
          <li
            key={step.label}
            aria-current={index === current ? 'step' : undefined}
            className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center"
          >
            {index > 0 ? (
              <span
                aria-hidden
                className={`absolute top-3 right-1/2 hidden h-0.5 w-full -translate-y-1/2 sm:block ${
                  step.done ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            ) : null}
            <span
              aria-hidden
              className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                step.done
                  ? 'bg-emerald-600 text-white'
                  : 'border-2 border-slate-300 bg-white text-slate-400'
              } ${index === current ? 'ring-4 ring-emerald-100' : ''}`}
            >
              {step.done ? '✓' : index + 1}
            </span>
            <span>
              <span
                className={`block text-sm ${
                  step.done ? 'font-medium text-slate-900' : 'text-slate-500'
                }`}
              >
                {step.label}
                <span className="sr-only">{step.done ? ' (done)' : ' (not yet)'}</span>
              </span>
              {step.when ? <span className="block text-xs text-slate-500">{step.when}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      {problem ? (
        <p role="alert" className="mt-4 rounded-md bg-red-50 p-2.5 text-sm text-red-800">
          {problem}
        </p>
      ) : null}
      {actions.length > 0 || note ? (
        <div className="mt-4 flex flex-wrap items-start gap-3 border-t border-slate-100 pt-4">
          {actions.map((item) => (
            <StepAction key={item.label} item={item} />
          ))}
          {note ? <p className="text-sm text-slate-600">{note}</p> : null}
        </div>
      ) : null}
    </Card>
  );
}
