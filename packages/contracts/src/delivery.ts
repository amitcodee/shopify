import { z } from 'zod';
import { gstStateFor } from './gst.js';

/** A PIN code (6 digits) or a PIN prefix (3–5 digits, e.g. "110" for most of Delhi). */
const pinPattern = /^\d{3,6}$/;

/** "110001, 4000\n560 001" → ["110001", "4000", "560001"]; spaces inside a PIN are dropped. */
export function parsePincodeList(text: string): string[] {
  const items = text
    .split(/[\n,;]+/)
    .map((s) => s.replace(/\s+/g, ''))
    .filter(Boolean);
  return [...new Set(items)];
}

const pincodeListSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => (typeof v === 'string' ? parsePincodeList(v) : parsePincodeList(v.join(','))))
  .pipe(
    z
      .array(z.string().regex(pinPattern, 'Use 6-digit PIN codes or 3–5 digit prefixes.'))
      .max(5000, 'Up to 5,000 PIN codes.'),
  );

export const pincodeModeSchema = z.enum(['ALL', 'ONLY', 'EXCEPT']);

/** Store → Settings → Shipping → Delivery: estimate and PIN code rules (Indian addresses). */
export const deliverySettingsSchema = z.object({
  /** Delivery estimate in days after the order, shown on product pages; null = not shown. */
  minDays: z.number().int().min(0).max(60).nullable().default(null),
  maxDays: z.number().int().min(0).max(90).nullable().default(null),
  /** ALL: deliver everywhere; ONLY: just the listed PINs; EXCEPT: everywhere but those. */
  pincodeMode: pincodeModeSchema.default('ALL'),
  pincodes: z.array(z.string()).default([]),
  /** PINs (or prefixes) where cash on delivery is not offered. */
  codBlockedPincodes: z.array(z.string()).default([]),
});
export type DeliverySettings = z.infer<typeof deliverySettingsSchema>;

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = deliverySettingsSchema.parse({});

/** PUT /admin/stores/:id/delivery-settings */
export const deliverySettingsInputSchema = z
  .strictObject({
    minDays: z.number().int().min(0).max(60).nullable(),
    maxDays: z.number().int().min(0).max(90).nullable(),
    pincodeMode: pincodeModeSchema,
    pincodes: pincodeListSchema,
    codBlockedPincodes: pincodeListSchema,
  })
  .refine((v) => (v.minDays === null) === (v.maxDays === null), {
    message: 'Enter both the fastest and slowest delivery days, or neither.',
    path: ['maxDays'],
  })
  .refine((v) => v.minDays === null || v.maxDays === null || v.minDays <= v.maxDays, {
    message: 'The slowest delivery cannot be faster than the fastest.',
    path: ['maxDays'],
  })
  .refine((v) => v.pincodeMode === 'ALL' || v.pincodes.length > 0, {
    message: 'Add at least one PIN code.',
    path: ['pincodes'],
  });

/** Reads stored settings, falling back to defaults for anything missing or malformed. */
export function readDeliverySettings(value: unknown): DeliverySettings {
  const parsed = deliverySettingsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : DEFAULT_DELIVERY_SETTINGS;
}

/** A 6-digit Indian PIN code with any spaces removed, or null. */
export function normalizePincode(value: string | null | undefined): string | null {
  const pin = (value ?? '').replace(/\s+/g, '');
  return /^[1-9]\d{5}$/.test(pin) ? pin : null;
}

function listed(list: readonly string[], pin: string): boolean {
  return list.some((p) => pin.startsWith(p));
}

/** Whether the store delivers to this PIN code under its rules. */
export function deliversToPincode(settings: DeliverySettings, pin: string): boolean {
  if (settings.pincodeMode === 'ONLY') return listed(settings.pincodes, pin);
  if (settings.pincodeMode === 'EXCEPT') return !listed(settings.pincodes, pin);
  return true;
}

/** Whether cash on delivery may be offered at this PIN code (the store must also allow COD). */
export function codAllowedAtPincode(settings: DeliverySettings, pin: string): boolean {
  return !listed(settings.codBlockedPincodes, pin);
}

/**
 * The state a PIN code most likely belongs to, from its first digits (India Post's postal
 * circles). A suggestion to prefill a form: the shopper can still change it.
 */
export function stateForPincode(value: string | null | undefined): string | null {
  const pin = normalizePincode(value);
  if (!pin) return null;
  const p3 = Number(pin.slice(0, 3));
  const name = PIN_RANGES.find(([from, to]) => p3 >= from && p3 <= to)?.[2] ?? null;
  return name ? (gstStateFor(name)?.name ?? null) : null;
}

/** [first 3 digits from, to, state] — more specific ranges first. */
const PIN_RANGES: readonly (readonly [number, number, string])[] = [
  [110, 110, 'Delhi'],
  [160, 160, 'Chandigarh'],
  [194, 194, 'Ladakh'],
  [246, 249, 'Uttarakhand'],
  [262, 263, 'Uttarakhand'],
  [403, 403, 'Goa'],
  [737, 737, 'Sikkim'],
  [744, 744, 'Andaman and Nicobar Islands'],
  [790, 792, 'Arunachal Pradesh'],
  [793, 794, 'Meghalaya'],
  [795, 795, 'Manipur'],
  [796, 796, 'Mizoram'],
  [797, 798, 'Nagaland'],
  [799, 799, 'Tripura'],
  [813, 816, 'Jharkhand'],
  [822, 835, 'Jharkhand'],
  [500, 509, 'Telangana'],
  [120, 136, 'Haryana'],
  [140, 159, 'Punjab'],
  [161, 169, 'Punjab'],
  [170, 177, 'Himachal Pradesh'],
  [180, 193, 'Jammu and Kashmir'],
  [200, 285, 'Uttar Pradesh'],
  [300, 345, 'Rajasthan'],
  [360, 396, 'Gujarat'],
  [400, 445, 'Maharashtra'],
  [450, 488, 'Madhya Pradesh'],
  [490, 497, 'Chhattisgarh'],
  [510, 535, 'Andhra Pradesh'],
  [560, 591, 'Karnataka'],
  [600, 643, 'Tamil Nadu'],
  [670, 695, 'Kerala'],
  [700, 743, 'West Bengal'],
  [745, 749, 'West Bengal'],
  [750, 770, 'Odisha'],
  [780, 788, 'Assam'],
  [800, 855, 'Bihar'],
];

/** GET /storefront/delivery/:pincode */
export const deliveryCheckSchema = z.object({
  pincode: z.string(),
  delivers: z.boolean(),
  cashOnDelivery: z.boolean(),
  /** Likely state for the PIN (for display and prefill), when known. */
  state: z.string().nullable(),
  estimate: z.object({ minDays: z.number().int(), maxDays: z.number().int() }).nullable(),
});
export type DeliveryCheck = z.infer<typeof deliveryCheckSchema>;
