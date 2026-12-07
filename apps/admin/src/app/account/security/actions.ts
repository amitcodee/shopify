'use server';

import type { TwoFactorSetup } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import QRCode from 'qrcode';
import { api } from '@/lib/api';
import { type FormState, requiredString, toFormState } from '@/lib/form';

/** Starts authenticator-app setup; the QR code is drawn here, so the secret stays server-side. */
export async function startTwoFactorAction(_: FormState): Promise<FormState> {
  try {
    const setup = await api<TwoFactorSetup>('/auth/2fa/setup', { method: 'POST' });
    const qrSvg = await QRCode.toString(setup.otpauthUrl, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    return { totpSetup: { ...setup, qrSvg } };
  } catch (error) {
    return toFormState(error);
  }
}

export async function enableTwoFactorAction(_: FormState, formData: FormData): Promise<FormState> {
  try {
    await api('/auth/2fa/enable', {
      method: 'POST',
      body: { code: requiredString(formData, 'code') },
    });
  } catch (error) {
    return { ...toFormState(error), totpSetup: undefined };
  }
  revalidatePath('/account/security');
  return { success: 'Two-factor authentication is on.' };
}

/** Emails a code that turns email 2FA on (when off) or off (when email 2FA is on). */
export async function sendEmailCodeAction(_: FormState): Promise<FormState> {
  try {
    const { sentTo } = await api<{ sentTo: string }>('/auth/2fa/email/send', { method: 'POST' });
    return { sentTo };
  } catch (error) {
    return toFormState(error);
  }
}

export async function enableEmailTwoFactorAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api('/auth/2fa/email/enable', {
      method: 'POST',
      body: { code: requiredString(formData, 'code') },
    });
  } catch (error) {
    return { ...toFormState(error), sentTo: state?.sentTo };
  }
  revalidatePath('/account/security');
  return { success: 'Two-factor authentication is on: we will email you a code at each sign-in.' };
}

export async function disableTwoFactorAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api('/auth/2fa/disable', {
      method: 'POST',
      body: { code: requiredString(formData, 'code') },
    });
  } catch (error) {
    return { ...toFormState(error), sentTo: state?.sentTo };
  }
  revalidatePath('/account/security');
  return { success: 'Two-factor authentication is off.' };
}
