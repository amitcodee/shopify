import { z } from 'zod';
import { paginated } from './common.js';

/** Support tickets: merchants ask platform support for help about one of their stores. */

export const SUPPORT_CATEGORIES = [
  { key: 'billing', label: 'Plan & billing' },
  { key: 'payments', label: 'Payments & payouts' },
  { key: 'orders', label: 'Orders & shipping' },
  { key: 'products', label: 'Products & inventory' },
  { key: 'storefront', label: 'Storefront & themes' },
  { key: 'domains', label: 'Domains & email' },
  { key: 'account', label: 'Account & staff' },
  { key: 'technical', label: 'Bug or error' },
  { key: 'other', label: 'Something else' },
] as const;
export const supportCategorySchema = z.enum(
  SUPPORT_CATEGORIES.map((c) => c.key) as [
    (typeof SUPPORT_CATEGORIES)[number]['key'],
    ...(typeof SUPPORT_CATEGORIES)[number]['key'][],
  ],
);
export type SupportCategory = z.infer<typeof supportCategorySchema>;

export const supportStatusSchema = z.enum(['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']);
export type SupportStatus = z.infer<typeof supportStatusSchema>;
export const supportPrioritySchema = z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']);
export type SupportPriority = z.infer<typeof supportPrioritySchema>;

/** Attachments: up to 3 per message, 5 MB each, images, PDF and plain text/CSV only. */
export const SUPPORT_MAX_FILES = 3;
export const SUPPORT_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const SUPPORT_FILE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/csv',
] as const;

const body = z.string().trim().min(1, 'Write a message').max(10_000);

/** Multipart fields of a new ticket (files go in `files`). */
export const createSupportTicketSchema = z.strictObject({
  subject: z.string().trim().min(3, 'Add a short subject').max(150),
  category: supportCategorySchema,
  priority: supportPrioritySchema.default('NORMAL'),
  body,
});

export const supportReplySchema = z.strictObject({
  body,
  /** Staff only: a note other staff see and the merchant never does. */
  internal: z
    .union([z.boolean(), z.enum(['true', 'false', 'on'])])
    .optional()
    .transform((v) => v === true || v === 'true' || v === 'on'),
  /** Staff only: status after the reply (default PENDING for a public reply). */
  status: supportStatusSchema.optional(),
});

export const updateSupportTicketSchema = z.strictObject({
  status: supportStatusSchema.optional(),
  priority: supportPrioritySchema.optional(),
  /** Platform staff user id, or null to unassign. */
  assignedToId: z.uuid().nullable().optional(),
});

export const supportTicketQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  /** `active` = OPEN or PENDING. */
  status: z.enum(['active', 'OPEN', 'PENDING', 'RESOLVED', 'CLOSED']).optional(),
  priority: supportPrioritySchema.optional(),
  /** Staff list only: `me`, `unassigned`, or a staff user id. */
  assignee: z.union([z.enum(['me', 'unassigned']), z.uuid()]).optional(),
  storeId: z.uuid().optional(),
  /** Ticket number or subject. */
  q: z.string().trim().max(100).optional(),
});

const person = z.object({ id: z.uuid(), name: z.string(), email: z.string() }).nullable();

export const supportTicketSummarySchema = z.object({
  id: z.uuid(),
  number: z.number().int(),
  store: z.object({ id: z.uuid(), name: z.string() }),
  subject: z.string(),
  category: supportCategorySchema,
  priority: supportPrioritySchema,
  status: supportStatusSchema,
  openedBy: person,
  assignedTo: person,
  messageCount: z.number().int(),
  /** Who wrote last (internal notes excluded for merchants). */
  lastFromStaff: z.boolean(),
  lastMessageAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});
export type SupportTicketSummary = z.infer<typeof supportTicketSummarySchema>;
export const supportTicketPageSchema = paginated(supportTicketSummarySchema).extend({
  /** Counts by status for the tabs (same store/assignee scope, ignoring the status filter). */
  counts: z.object({
    OPEN: z.number().int(),
    PENDING: z.number().int(),
    RESOLVED: z.number().int(),
    CLOSED: z.number().int(),
  }),
});
export type SupportTicketPage = z.infer<typeof supportTicketPageSchema>;

export const supportMessageSchema = z.object({
  id: z.uuid(),
  author: person,
  fromStaff: z.boolean(),
  internal: z.boolean(),
  body: z.string(),
  attachments: z.array(
    z.object({
      id: z.uuid(),
      filename: z.string(),
      contentType: z.string(),
      size: z.number().int(),
    }),
  ),
  createdAt: z.iso.datetime(),
});
export type SupportMessage = z.infer<typeof supportMessageSchema>;

export const supportTicketSchema = supportTicketSummarySchema.extend({
  resolvedAt: z.iso.datetime().nullable(),
  messages: z.array(supportMessageSchema),
});
export type SupportTicket = z.infer<typeof supportTicketSchema>;

/** Platform staff who can be assigned tickets. */
export const supportStaffSchema = z.array(
  z.object({ id: z.uuid(), name: z.string(), email: z.string(), role: z.string() }),
);
export type SupportStaff = z.infer<typeof supportStaffSchema>;
