'use client';

import type { AdminNotification, Notifications } from '@repo/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { markSeenAction, pollNotificationsAction } from '@/app/notifications/actions';
import { toast } from '@/lib/toast';
import { Icon, type IconName } from './icons';

const POLL_MS = 30_000;
const noSubscribe = () => () => {};

/** The list each kind of item is counted against. */
const LIST_OF: Record<AdminNotification['kind'], string> = {
  order: 'orders',
  customer: 'customers',
  store: 'stores',
  user: 'users',
  ticket: 'tickets',
};

const ICON_OF: Record<AdminNotification['kind'], IconName> = {
  order: 'orders',
  customer: 'customers',
  store: 'store',
  user: 'users',
  ticket: 'help',
};

function hrefFor(item: AdminNotification, base: string): string {
  switch (item.kind) {
    case 'order':
      return `${base}/orders/${item.id}`;
    case 'customer':
      // The platform console has no customer page; open the store's customer list instead.
      return base === '/platform' ? `/platform/customers` : `${base}/customers/${item.id}`;
    case 'store':
      return `/platform/stores/${item.id}`;
    case 'user':
      return `/platform/users/${item.id}`;
    case 'ticket':
      return `/platform/support/${item.id}`;
  }
}

function ago(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

const total = (n: Notifications | null) =>
  n ? Object.values(n.counts).reduce((a, b) => a + b, 0) : 0;

/**
 * Header bell: new orders and customers (or, on the platform console, stores, users and
 * tickets) since each list was last opened. Checks every 30 seconds while the tab is visible;
 * something new shows a toast, an optional desktop notification, and refreshes the sidebar
 * badges.
 */
export function NotificationsBell({
  scope,
  base,
  initial,
}: {
  /** A store id, or "platform". */
  scope: string;
  /** Link prefix for store items, e.g. /s/<storeId>. */
  base: string;
  initial: Notifications | null;
}) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [shownInitial, setShownInitial] = useState(initial);
  // The server re-rendered the layout (e.g. after a list was marked seen): take its numbers.
  if (initial !== shownInitial) {
    setShownInitial(initial);
    setData(initial);
  }
  const [open, setOpen] = useState(false);
  const browserPermission = useSyncExternalStore(
    noSubscribe,
    () => ('Notification' in window ? Notification.permission : 'unsupported'),
    () => 'unsupported' as const,
  );
  const [asked, setAsked] = useState<NotificationPermission | null>(null);
  const permission = asked ?? browserPermission;
  const previous = useRef(initial);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    previous.current = initial;
  }, [initial]);

  useEffect(() => {
    let stopped = false;
    async function check() {
      const alerts = 'Notification' in window && Notification.permission === 'granted';
      if (document.visibilityState !== 'visible' && !alerts) return;
      const next = await pollNotificationsAction(scope).catch(() => null);
      if (stopped || !next) return;
      const before = previous.current;
      previous.current = next;
      setData(next);
      const grown = Object.keys(next.counts).filter(
        (list) => (next.counts[list] ?? 0) > (before?.counts[list] ?? 0),
      );
      if (grown.length === 0) return;
      const newest = next.recent.find((item) => grown.includes(LIST_OF[item.kind]));
      if (newest) {
        toast(newest.title, { tone: 'info' });
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
          new Notification(newest.title, { body: newest.detail, tag: newest.id });
        }
      }
      router.refresh();
    }
    const timer = setInterval(() => void check(), POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [scope, router]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const count = total(data);
  // Of each kind, the newest `counts[list]` items are the new ones.
  const remaining = { ...(data?.counts ?? {}) };
  const items = (data?.recent ?? []).map((item) => {
    const list = LIST_OF[item.kind];
    const isNew = (remaining[list] ?? 0) > 0;
    if (isNew) remaining[list] = (remaining[list] ?? 0) - 1;
    return { item, isNew };
  });

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={count ? `Notifications, ${count} new` : 'Notifications'}
        onClick={() => setOpen((v) => !v)}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900"
      >
        <Icon name="bell" className="h-[18px] w-[18px]" />
        {count ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white"
          >
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          id={panelId}
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {count ? <span className="text-xs text-slate-500">{count} new</span> : null}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Nothing new in the last 7 days.
            </p>
          ) : (
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
              {items.map(({ item, isNew }) => (
                <li key={`${item.kind}-${item.id}`}>
                  <Link
                    href={hrefFor(item, base)}
                    onClick={() => setOpen(false)}
                    className={`flex gap-3 px-4 py-3 hover:bg-slate-50 ${isNew ? 'bg-indigo-50/50' : ''}`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                      <Icon name={ICON_OF[item.kind]} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                        <span className="truncate">{item.title}</span>
                        {isNew ? (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-indigo-600"
                            aria-label="new"
                          />
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{item.detail}</span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">{ago(item.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {permission === 'default' ? (
            <div className="border-t border-slate-100 px-4 py-3">
              <button
                type="button"
                onClick={async () => setAsked(await Notification.requestPermission())}
                className="text-sm font-medium text-indigo-700 hover:underline"
              >
                Turn on desktop alerts for new items
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Clears a list's badge when the page showing it opens. */
export function MarkSeen({ scope, list }: { scope: string; list: string }) {
  const router = useRouter();
  useEffect(() => {
    void markSeenAction(scope, list).then(() => router.refresh());
  }, [scope, list, router]);
  return null;
}
