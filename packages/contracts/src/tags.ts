import { z } from 'zod';

/** "VIP, wholesale" → ["vip", "wholesale"]: trimmed, lower-case, unique. */
export function parseTags(value: string | readonly string[]): string[] {
  const items = (typeof value === 'string' ? value.split(',') : [...value])
    .map((t) => t.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter(Boolean);
  return [...new Set(items)];
}

export const tagsInputSchema = z
  .union([z.string(), z.array(z.string())])
  .transform(parseTags)
  .pipe(
    z
      .array(z.string().max(40, 'Tags are at most 40 characters.'))
      .max(30, 'Up to 30 tags.'),
  );
