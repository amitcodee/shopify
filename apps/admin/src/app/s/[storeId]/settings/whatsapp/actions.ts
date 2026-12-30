'use server';

import type {
  WhatsappAuto,
  WhatsappMessageKind,
  WhatsappPairing,
  WhatsappQr,
  WhatsappStatus,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import type { FormState } from '@/lib/form';
import { toFormState } from '@/lib/form';

export type WhatsappResult<T> = { ok: true; data: T } | { ok: false; error: string };

const base = (storeId: string) => `/admin/stores/${storeId}/whatsapp`;
const page = (storeId: string) => `/s/${storeId}/settings/whatsapp`;

/** The API's message, worded for the merchant. */
function failed<T>(error: unknown): WhatsappResult<T> {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 429) {
    return { ok: false, error: 'That was a lot of tries. Wait a minute and try again.' };
  }
  const fields = (error.problem as { errors?: { path: string; message: string }[] }).errors;
  if (error.status === 400 && fields?.length) {
    return { ok: false, error: fields.map((f) => f.message).join(' ') };
  }
  return { ok: false, error: error.message || 'Something went wrong. Please try again.' };
}

/** Starts linking the store's number (the QR follows). */
export async function connectWhatsappAction(
  storeId: string,
): Promise<WhatsappResult<WhatsappStatus>> {
  try {
    const data = await api<WhatsappStatus>(`${base(storeId)}/connect`, { method: 'POST' });
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

/** Polled while the merchant scans. */
export async function whatsappQrAction(storeId: string): Promise<WhatsappResult<WhatsappQr>> {
  try {
    return { ok: true, data: await api<WhatsappQr>(`${base(storeId)}/qr`) };
  } catch (error) {
    return failed(error);
  }
}

export async function whatsappPairingAction(
  storeId: string,
  phone: string,
): Promise<WhatsappResult<WhatsappPairing>> {
  try {
    const data = await api<WhatsappPairing>(`${base(storeId)}/pairing-code`, {
      method: 'POST',
      body: { phone },
    });
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

/** The link became ready (or was dropped): show the page for the new state. */
export async function refreshWhatsappAction(storeId: string): Promise<void> {
  revalidatePath(page(storeId));
}

export async function saveWhatsappSettingsAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const on = (name: string) => formData.get(name) === 'on';
  const auto: WhatsappAuto = {
    orderConfirmed: on('orderConfirmed'),
    codConfirm: on('codConfirm'),
    shipped: on('shipped'),
    delivery: on('delivery'),
    cancelled: on('cancelled'),
  };
  try {
    await api(`${base(storeId)}/settings`, { method: 'PUT', body: { auto } });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(page(storeId));
  return { success: 'WhatsApp settings saved.' };
}

export async function testWhatsappAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`${base(storeId)}/test`, {
      method: 'POST',
      body: { phone: String(formData.get('phone') ?? '') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(page(storeId));
  return { success: 'Test message sent. Check WhatsApp on that phone.' };
}

export async function disconnectWhatsappAction(storeId: string): Promise<void> {
  await api(base(storeId), { method: 'DELETE' });
  revalidatePath(page(storeId));
}

/** Sends one message about an order by hand (from the order page). */
export async function sendOrderWhatsappAction(
  storeId: string,
  orderId: string,
  kind: WhatsappMessageKind,
): Promise<WhatsappResult<null>> {
  try {
    await api(`${base(storeId)}/orders/${orderId}`, { method: 'POST', body: { kind } });
  } catch (error) {
    return failed(error);
  }
  revalidatePath(`/s/${storeId}/orders/${orderId}`);
  return { ok: true, data: null };
}
