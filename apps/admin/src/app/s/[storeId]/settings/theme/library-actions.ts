'use server';

import type { StoreTheme, StoreThemeCreate } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

export type LibraryResult = { ok: true } | { ok: false; error: string };

const base = (storeId: string) => `/admin/stores/${storeId}/themes`;
const page = (storeId: string) => `/s/${storeId}/settings/theme`;

async function attempt(storeId: string, run: () => Promise<unknown>): Promise<LibraryResult> {
  try {
    await run();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, error: error.message };
  }
  revalidatePath(page(storeId));
  return { ok: true };
}

/** Creates a theme and opens it in the editor. */
export async function createThemeAction(
  storeId: string,
  input: StoreThemeCreate,
): Promise<LibraryResult> {
  let created: StoreTheme | null = null;
  const result = await attempt(storeId, async () => {
    created = await api<StoreTheme>(base(storeId), { method: 'POST', body: input });
    await api(`${base(storeId)}/${created.id}/edit`, { method: 'POST' });
  });
  if (result.ok && created) redirect(`${page(storeId)}/editor`);
  return result;
}

export async function editThemeAction(storeId: string, themeId: string): Promise<LibraryResult> {
  const result = await attempt(storeId, () =>
    api(`${base(storeId)}/${themeId}/edit`, { method: 'POST' }),
  );
  if (result.ok) redirect(`${page(storeId)}/editor`);
  return result;
}

export async function publishThemeAction(storeId: string, themeId: string) {
  return attempt(storeId, () => api(`${base(storeId)}/${themeId}/publish`, { method: 'POST' }));
}

export async function renameThemeAction(storeId: string, themeId: string, name: string) {
  return attempt(storeId, () =>
    api(`${base(storeId)}/${themeId}`, { method: 'PATCH', body: { name } }),
  );
}

export async function duplicateThemeAction(storeId: string, themeId: string) {
  return attempt(storeId, () => api(`${base(storeId)}/${themeId}/duplicate`, { method: 'POST' }));
}

export async function deleteThemeAction(storeId: string, themeId: string) {
  return attempt(storeId, () => api(`${base(storeId)}/${themeId}`, { method: 'DELETE' }));
}
