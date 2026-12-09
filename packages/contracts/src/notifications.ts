import { z } from 'zod';

/**
 * Admin notifications: how many orders, customers (and, for the platform, stores, users and
 * support tickets) arrived since the signed-in user last opened that list, plus the latest few.
 * "Last opened" times are kept by the admin per browser and sent as query parameters.
 */

const since = z.iso.datetime().optional();

export const storeNotificationsQuerySchema = z.object({ orders: since, customers: since });
export const platformNotificationsQuerySchema = z.object({
  orders: since,
  customers: since,
  stores: since,
  users: since,
  tickets: since,
});

export const NOTIFICATION_KINDS = ['order', 'customer', 'store', 'user', 'ticket'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const adminNotificationSchema = z.object({
  kind: z.enum(NOTIFICATION_KINDS),
  id: z.string(),
  /** e.g. "Order #1004" or the customer's name. */
  title: z.string(),
  /** e.g. "₹1,299.00 · Asha Verma" or an email address. */
  detail: z.string(),
  /** For store-scoped items on the platform console. */
  storeId: z.string().optional(),
  at: z.iso.datetime(),
});
export type AdminNotification = z.infer<typeof adminNotificationSchema>;

export const notificationsSchema = z.object({
  /** New items per list since it was last opened (lists the user may not read are absent). */
  counts: z.record(z.string(), z.number().int().nonnegative()),
  /** The newest items from the last 7 days, newest first. */
  recent: z.array(adminNotificationSchema),
});
export type Notifications = z.infer<typeof notificationsSchema>;

/** When a list was never opened in this browser, items from the last 7 days count as new. */
export const NOTIFICATION_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
