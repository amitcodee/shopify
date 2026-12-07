import { z } from 'zod';
import { themeInputSchema } from './settings.js';

/** The unpublished theme being edited in the theme editor (null when there is none). */
export const themeDraftSchema = z.object({
  preset: themeInputSchema.shape.preset,
  settings: themeInputSchema.shape.settings,
  updatedAt: z.iso.datetime(),
  /** The saved theme (theme library) this draft edits; absent or null for the live design. */
  theme: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
});
export type ThemeDraft = z.output<typeof themeDraftSchema>;

// ── Theme library (Pro: `custom_themes`) ──────────────────────────────────────

export const MAX_STORE_THEMES = 20;

/** One of the merchant's own saved themes. */
export const storeThemeSchema = z.object({
  id: z.string(),
  name: z.string(),
  preset: themeInputSchema.shape.preset,
  settings: themeInputSchema.shape.settings,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** Its design is what the storefront shows now. */
  live: z.boolean(),
  /** It is open in the theme editor. */
  editing: z.boolean(),
});
export type StoreTheme = z.output<typeof storeThemeSchema>;

export const themeLibrarySchema = z.object({
  themes: z.array(storeThemeSchema),
  /** The store's plan includes designing own themes. */
  allowed: z.boolean(),
});
export type ThemeLibrary = z.output<typeof themeLibrarySchema>;

const themeName = z.string().trim().min(1, 'Give your theme a name').max(60);

export const storeThemeCreateSchema = z.strictObject({
  name: themeName,
  /** Start from an empty page, the current live design, or a catalog template. */
  source: z.enum(['blank', 'live', 'template']),
  templateId: z.string().trim().max(60).optional(),
});
export type StoreThemeCreate = z.input<typeof storeThemeCreateSchema>;

export const storeThemeRenameSchema = z.strictObject({ name: themeName });

/** A short-lived signed token that lets the editor's preview frame render the draft. */
export const themePreviewTokenSchema = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime(),
});
export type ThemePreviewToken = z.output<typeof themePreviewTokenSchema>;

/** Query parameter (and cookie) carrying a preview token to the storefront. */
export const THEME_DRAFT_PARAM = 'theme_draft';
/** Request header the storefront forwards the preview token to the API in. */
export const THEME_DRAFT_HEADER = 'x-theme-draft';

/**
 * "Ask AI" in the theme editor: a request in plain words, applied to the current draft. Sent as
 * JSON, or as multipart (`payload` JSON + up to 3 reference `images`).
 */
export const themeAiInputSchema = z.strictObject({
  prompt: z.string().trim().min(3).max(2000),
  theme: themeInputSchema,
  /** A site to take inspiration from (its colors, fonts and feel are read). */
  url: z
    .string()
    .trim()
    .max(2000)
    .refine((v) => v === '' || /^https?:\/\/[^\s]+$/i.test(v), 'Paste a full http(s):// link')
    .default(''),
});
export type ThemeAiInput = z.input<typeof themeAiInputSchema>;

export const themeAiResultSchema = z.object({
  /** What was changed, in a sentence or two, for the merchant. */
  summary: z.string(),
  theme: themeInputSchema,
  /** Setting keys that changed (plus "preset"). */
  changed: z.array(z.string()),
});
export type ThemeAiResult = z.output<typeof themeAiResultSchema>;

/** Messages between the theme editor and the storefront preview frame (postMessage). */
export type PreviewMessage =
  | { source: 'cp-editor'; type: 'refresh' }
  | { source: 'cp-editor'; type: 'select'; section: string }
  | { source: 'cp-preview'; type: 'ready' }
  | { source: 'cp-preview'; type: 'section'; section: string };
