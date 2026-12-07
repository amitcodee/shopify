'use server';

import type {
  Collection,
  StoreApps,
  Theme,
  ThemeAiResult,
  ThemeDraft,
  ThemePreviewToken,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';

/** Result of an editor action: data on success, or a message to show the merchant. */
export type EditorResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function attempt<T>(run: () => Promise<T>): Promise<EditorResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, error: error.message };
  }
}

const base = (storeId: string) => `/admin/stores/${storeId}`;

export async function saveDraftAction(storeId: string, theme: Theme) {
  return attempt(() =>
    api<ThemeDraft>(`${base(storeId)}/theme/draft`, { method: 'PUT', body: theme }),
  );
}

export async function discardDraftAction(storeId: string) {
  return attempt(async () => {
    await api(`${base(storeId)}/theme/draft`, { method: 'DELETE' });
    return api<Theme>(`${base(storeId)}/theme`);
  });
}

export async function publishDraftAction(storeId: string, theme: Theme) {
  const result = await attempt(async () => {
    // Save the latest edits first, so what is published is exactly what is on screen.
    await api(`${base(storeId)}/theme/draft`, { method: 'PUT', body: theme });
    return api<Theme>(`${base(storeId)}/theme/draft/publish`, { method: 'POST' });
  });
  if (result.ok) revalidatePath(`/s/${storeId}/settings/theme`);
  return result;
}

export async function previewTokenAction(storeId: string) {
  return attempt(() =>
    api<ThemePreviewToken>(`${base(storeId)}/theme/preview-token`, { method: 'POST' }),
  );
}

export async function askAiAction(
  storeId: string,
  formData: FormData,
): Promise<EditorResult<ThemeAiResult>> {
  const body = new FormData();
  body.set('payload', String(formData.get('payload') ?? '{}'));
  for (const file of formData.getAll('images')) {
    if (file instanceof File && file.size > 0) body.append('images', file, file.name);
  }
  try {
    const data = await api<ThemeAiResult>(`${base(storeId)}/theme/ai`, { method: 'POST', body });
    return { ok: true, data };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 503) {
      return {
        ok: false,
        error: 'Turn on the AI design app in Apps and connect your AI model to use Ask AI.',
      };
    }
    if (error.status === 429 && !/rate limiting this key/.test(error.message)) {
      return { ok: false, error: 'That was a lot of requests. Wait a minute and try again.' };
    }
    return {
      ok: false,
      error: error.message || 'The AI assistant could not respond. Please try again.',
    };
  }
}

export async function saveAppsAction(storeId: string, apps: StoreApps) {
  const result = await attempt(() =>
    api<StoreApps>(`${base(storeId)}/apps`, { method: 'PUT', body: apps }),
  );
  if (result.ok) revalidatePath(`/s/${storeId}/apps`);
  return result;
}

/** Uploads a logo or favicon; the editor puts the returned link into the draft. */
export async function uploadThemeAssetAction(storeId: string, form: FormData) {
  return attempt(() =>
    api<{ url: string; width: number; height: number }>(`${base(storeId)}/theme/assets`, {
      method: 'POST',
      body: form,
    }),
  );
}

/** Published and hidden collections, for the "Featured collection" block's picker. */
export async function listCollectionsAction(
  storeId: string,
): Promise<{ handle: string; title: string; published: boolean }[]> {
  const list = await api<Collection[]>(`${base(storeId)}/collections`).catch(
    () => [] as Collection[],
  );
  return list.map((c) => ({ handle: c.handle, title: c.title, published: c.published }));
}
