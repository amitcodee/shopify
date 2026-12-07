'use server';

import type {
  AiChatMessage,
  AiConnection,
  AiConnectionInput,
  AiInsightsReply,
  AiModels,
  AiProductSuggestion,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

const base = (storeId: string) => `/admin/stores/${storeId}/ai`;

/** The API's message, worded for the merchant. */
function failed<T>(error: unknown): AiResult<T> {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 429 && !/rate limiting this key/.test(error.message)) {
    return { ok: false, error: 'That was a lot of requests. Wait a minute and try again.' };
  }
  const fields = (error.problem as { errors?: { path: string; message: string }[] }).errors;
  if (error.status === 400 && fields?.length) {
    return { ok: false, error: fields.map((f) => f.message).join(' ') };
  }
  return { ok: false, error: error.message || 'Something went wrong. Please try again.' };
}

export async function aiModelsAction(
  storeId: string,
  provider: string,
  apiKey: string,
): Promise<AiResult<string[]>> {
  try {
    const data = await api<AiModels>(`${base(storeId)}/models`, {
      method: 'POST',
      body: { provider, ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}) },
    });
    return { ok: true, data: data.models };
  } catch (error) {
    return failed(error);
  }
}

export async function connectAiAction(
  storeId: string,
  input: AiConnectionInput,
): Promise<AiResult<AiConnection>> {
  try {
    const data = await api<AiConnection>(base(storeId), {
      method: 'PUT',
      body: { ...input, apiKey: input.apiKey?.trim() || undefined },
    });
    revalidatePath(`/s/${storeId}`, 'layout');
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

export async function disconnectAiAction(storeId: string): Promise<AiResult<null>> {
  try {
    await api(base(storeId), { method: 'DELETE' });
    revalidatePath(`/s/${storeId}`, 'layout');
    return { ok: true, data: null };
  } catch (error) {
    return failed(error);
  }
}

/** Product writing tools: `formData` holds `payload` (JSON) and optional `images`. */
export async function aiProductAction(
  storeId: string,
  formData: FormData,
): Promise<AiResult<AiProductSuggestion>> {
  const body = new FormData();
  body.set('payload', String(formData.get('payload') ?? '{}'));
  for (const file of formData.getAll('images')) {
    if (file instanceof File && file.size > 0) body.append('images', file, file.name);
  }
  try {
    const data = await api<AiProductSuggestion>(`${base(storeId)}/product`, {
      method: 'POST',
      body,
    });
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

export async function aiInsightsAction(
  storeId: string,
  messages: AiChatMessage[],
  days: number,
): Promise<AiResult<AiInsightsReply>> {
  try {
    const data = await api<AiInsightsReply>(`${base(storeId)}/insights`, {
      method: 'POST',
      body: { messages, days },
    });
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}
