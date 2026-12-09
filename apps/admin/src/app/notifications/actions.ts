'use server';

import type { Notifications } from '@repo/contracts';
import { cookies } from 'next/headers';
import {
  loadNotifications,
  type NotificationScope,
  PLATFORM_LISTS,
  readSeen,
  SEEN_COOKIE,
  STORE_LISTS,
} from '@/lib/notifications';

const SCOPE = /^(platform|[0-9a-f-]{36})$/;

/** Marks a list (orders, customers, stores, ...) as seen now, clearing its badge. */
export async function markSeenAction(scope: NotificationScope, list: string): Promise<void> {
  const lists: readonly string[] = scope === 'platform' ? PLATFORM_LISTS : STORE_LISTS;
  if (!SCOPE.test(scope) || !lists.includes(list)) return;
  const seen = await readSeen();
  seen[`${scope}:${list}`] = new Date().toISOString();
  // Keep the cookie small: at most 60 entries, newest kept.
  const entries = Object.entries(seen)
    .sort((a, b) => b[1].localeCompare(a[1]))
    .slice(0, 60);
  (await cookies()).set(SEEN_COOKIE, JSON.stringify(Object.fromEntries(entries)), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
  });
}

/** The bell's periodic check. */
export async function pollNotificationsAction(
  scope: NotificationScope,
): Promise<Notifications | null> {
  if (!SCOPE.test(scope)) return null;
  return loadNotifications(scope);
}
