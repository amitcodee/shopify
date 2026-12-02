import { formatMoney } from '@repo/contracts';
import type { BadgeTone } from '@/components/ui';

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Amounts in several currencies, e.g. "₹1,200.00 · $40.00"; a dash when empty. */
export function moneyList(list: { currency: string; amount: number }[]): string {
  const shown = list.filter((m) => m.amount !== 0);
  return shown.length === 0
    ? formatMoney(0, 'INR')
    : shown.map((m) => formatMoney(m.amount, m.currency)).join(' · ');
}

const TONES: Record<string, BadgeTone> = {
  ACTIVE: 'green',
  PAID: 'green',
  SUCCEEDED: 'green',
  OPEN: 'blue',
  TRIALING: 'blue',
  PENDING: 'yellow',
  PENDING_PAYMENT: 'yellow',
  PAST_DUE: 'yellow',
  ONBOARDING: 'yellow',
  PARTIALLY_REFUNDED: 'yellow',
  SUSPENDED: 'red',
  FAILED: 'red',
  EXPIRED: 'red',
  RESTRICTED: 'red',
  CANCELLED: 'gray',
  CLOSED: 'gray',
  REFUNDED: 'gray',
  VOID: 'gray',
  VOIDED: 'gray',
  DISCONNECTED: 'gray',
};

export function statusTone(status: string): BadgeTone {
  return TONES[status.toUpperCase()] ?? 'gray';
}

export function statusLabel(status: string): string {
  const text = status.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
