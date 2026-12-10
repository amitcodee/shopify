import { type CustomerAccount, formatMoney } from '@repo/contracts';
import Link from 'next/link';
import { LineThumb } from '@/components/line-thumb';
import { formatDate, orderStage, TONES } from '@/lib/account';

export function OrderList({ orders }: { orders: CustomerAccount['orders'] }) {
  return (
    <ul className="space-y-3">
      {orders.map((o) => {
        const stage = orderStage(o);
        const more = o.itemCount - o.titles.length;
        return (
          <li key={o.number}>
            <Link
              href={`/account/orders/${o.number}`}
              className="group flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-page p-4 transition hover:border-zinc-400 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
            >
              <div className="flex shrink-0 -space-x-3">
                {(o.images.length ? o.images.slice(0, 3) : [null]).map((src, i) => (
                  <span key={i} className="rounded-lg ring-2 ring-[var(--store-bg,#fff)]">
                    <LineThumb src={src} />
                  </span>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-zinc-900">Order #{o.number}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[stage.tone]}`}
                  >
                    {stage.label}
                  </span>
                  {o.cashOnDelivery && o.financialStatus !== 'PAID' && o.status !== 'CANCELLED' ? (
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600">
                      Cash on delivery
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 truncate text-sm text-zinc-600">
                  {o.titles.join(', ')}
                  {more > 0 ? ` + ${more} more` : ''}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Placed {formatDate(o.createdAt)} · {o.itemCount}{' '}
                  {o.itemCount === 1 ? 'item' : 'items'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {formatMoney(o.total, o.currency)}
                </span>
                <span className="text-sm font-medium text-zinc-500 group-hover:text-zinc-900">
                  View →
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function EmptyCard({
  title,
  text,
  href,
  cta,
}: {
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center">
      <p className="font-semibold text-zinc-900">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-600">{text}</p>
      <Link href={href} className="btn btn-strong mt-6 inline-flex min-h-11 px-5 text-sm">
        {cta}
      </Link>
    </div>
  );
}

export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-6">
      <h1 className="page-title t-title text-3xl sm:text-4xl">{title}</h1>
      {intro ? <p className="mt-2 text-zinc-600">{intro}</p> : null}
    </div>
  );
}
