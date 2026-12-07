'use server';

import {
  type AuthSession,
  findThemeTemplate,
  type LoginResult,
  safeRelativePath,
} from '@repo/contracts';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';
import { clearSessionCookie, setSessionCookie, setStartTemplate } from '@/lib/session';

function safeNext(value: FormDataEntryValue | null): string {
  // Only same-origin relative paths: prevents open redirects after login.
  return safeRelativePath(value, '/stores');
}

/** Password step, then (for 2FA accounts) the one-time-code step with the signed challenge. */
export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  const mfaToken = optionalString(formData, 'mfaToken');
  const mfaMethod = optionalString(formData, 'mfaMethod') === 'email' ? 'email' : 'totp';
  const sentTo = optionalString(formData, 'sentTo');
  try {
    if (mfaToken) {
      const session = await api<AuthSession>('/auth/login/mfa', {
        method: 'POST',
        auth: false,
        body: { mfaToken, code: requiredString(formData, 'code') },
      });
      await setSessionCookie(session.token, session.expiresAt);
    } else {
      const result = await api<LoginResult>('/auth/login', {
        method: 'POST',
        auth: false,
        body: {
          email: requiredString(formData, 'email'),
          password: requiredString(formData, 'password'),
        },
      });
      if (result.mfaRequired) {
        return {
          mfaToken: result.mfaToken,
          mfaMethod: result.mfaMethod ?? 'totp',
          sentTo: result.sentTo,
        };
      }
      await setSessionCookie(result.token, result.expiresAt);
    }
  } catch (error) {
    const state = toFormState(error, formData);
    return mfaToken ? { ...state, mfaToken, mfaMethod, sentTo } : state;
  }
  redirect(safeNext(formData.get('next')));
}

/** Email 2FA: send a fresh sign-in code for the same challenge. */
export async function resendLoginCodeAction(state: FormState): Promise<FormState> {
  if (!state?.mfaToken) return state;
  try {
    const { sentTo } = await api<{ sentTo: string }>('/auth/login/mfa/resend', {
      method: 'POST',
      auth: false,
      body: { mfaToken: state.mfaToken },
    });
    return { ...state, error: undefined, sentTo, success: `New code sent to ${sentTo}.` };
  } catch (error) {
    return {
      ...toFormState(error),
      mfaToken: state.mfaToken,
      mfaMethod: 'email',
      sentTo: state.sentTo,
    };
  }
}

export async function signupAction(_: FormState, formData: FormData): Promise<FormState> {
  try {
    const session = await api<AuthSession>('/auth/signup', {
      method: 'POST',
      auth: false,
      body: {
        name: requiredString(formData, 'name'),
        email: requiredString(formData, 'email'),
        password: requiredString(formData, 'password'),
      },
    });
    await setSessionCookie(session.token, session.expiresAt);
  } catch (error) {
    return toFormState(error, formData);
  }
  const template = findThemeTemplate(String(formData.get('template') ?? ''));
  if (template) await setStartTemplate(template.id);
  redirect('/verify-email');
}

export async function logoutAction(): Promise<void> {
  try {
    await api('/auth/logout', { method: 'POST' });
  } finally {
    await clearSessionCookie();
  }
  redirect('/login');
}
