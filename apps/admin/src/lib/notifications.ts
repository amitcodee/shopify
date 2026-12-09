import 'server-only';
import type { Notifications } from '@repo/contracts';
import { cookies } from 'next/headers';
import { api } from '@/lib/api';

/**
 * When this browser last opened each list, as `{ "<scope>:<list>": ISO time }` in one cookie.
 * The scope is a store id, or "platform" for the platform console.
 */
export const SEEN_COOKIE = 'admin_seen';
export type NotificationScope = string;

export const STORE_LISTS = ['orders', 'customers'] as const;
export const PLATFORM_LISTS = ['orders', 'customers', 'stores', 'users', 'tickets'] as const;

export async function readSeen(): Promise<Record<string, string>> {
  try {
    const raw = (await cookies()).get(SEEN_COOKIE)?.value;
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** New-item counts and the latest items for a store or the platform; null when unavailable. */
export async function loadNotifications(scope: NotificationScope): Promise<Notifications | null> {
  const seen = await readSeen();
  const lists = scope === 'platform' ? PLATFORM_LISTS : STORE_LISTS;
  const query = new URLSearchParams();
  for (const list of lists) {
    const at = seen[`${scope}:${list}`];
    if (at) query.set(list, at);
  }
  const path =
    scope === 'platform'
      ? `/platform/notifications?${query}`
      : `/admin/stores/${scope}/notifications?${query}`;
  return api<Notifications>(path).catch(() => null);
}
