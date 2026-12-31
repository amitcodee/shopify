'use server';

// These actions return { redirectTo } and the browser performs a full navigation, which also
// refreshes the header (account/cart state); see FollowRedirect.

import type { CustomerRegisterResult, CustomerSession } from '@repo/contracts';
import type { FormResult } from '@/components/form';
import { sf, StorefrontApiError } from '@/lib/api';
import {
  clearSignupClaim,
  getCustomerToken,
  getSignupClaim,
  setCustomerToken,
  setSignupClaim,
} from '@/lib/shop';
import { revalidatePath } from 'next/cache';

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function toResult(error: unknown): FormResult {
  if (!(error instanceof StorefrontApiError)) throw error;
  const fieldErrors: Record<string, string> = {};
  for (const e of error.problem.errors ?? []) fieldErrors[e.path] ??= e.message;
  return {
    error: error.problem.errors?.length ? 'Please check the highlighted fields.' : error.message,
    fieldErrors,
  };
}

export async function loginAction(_: FormResult, formData: FormData): Promise<FormResult> {
  try {
    const session = await sf<CustomerSession>('/customers/login', {
      method: 'POST',
      body: { email: str(formData, 'email'), password: str(formData, 'password') },
    });
    await setCustomerToken(session.token, session.expiresAt);
  } catch (error) {
    return toResult(error);
  }
  return { redirectTo: safeReturnPath(str(formData, 'next')) ?? '/account' };
}

/** A path on this store to go back to after signing in; anything else is ignored. */
function safeReturnPath(value: string): string | null {
  return /^\/(?!\/)[\w\-./?=&#%]{0,300}$/.test(value) ? value : null;
}

export async function registerAction(_: FormResult, formData: FormData): Promise<FormResult> {
  let result: CustomerRegisterResult;
  try {
    result = await sf<CustomerRegisterResult>('/customers/register', {
      method: 'POST',
      body: {
        name: str(formData, 'name'),
        email: str(formData, 'email'),
        phone: str(formData, 'phone'),
        password: str(formData, 'password'),
        acceptsMarketing: formData.get('acceptsMarketing') === 'on',
      },
    });
  } catch (error) {
    const failed = toResult(error);
    return (
      failed && {
        ...failed,
        values: {
          name: str(formData, 'name'),
          email: str(formData, 'email'),
          phone: str(formData, 'phone'),
        },
      }
    );
  }
  if (result.status === 'activation_sent') {
    // Same message for a new email and for one with past guest orders: it must not reveal which.
    await setSignupClaim(result.claim);
    return {
      success:
        'Your account is ready. We sent you an email: open the link in it on this device to confirm your address, and you are signed in. Your password is already saved.',
    };
  }
  await setCustomerToken(result.session.token, result.session.expiresAt);
  return { redirectTo: '/account' };
}

export async function forgotPasswordAction(_: FormResult, formData: FormData): Promise<FormResult> {
  try {
    await sf('/customers/password-reset', {
      method: 'POST',
      body: { email: str(formData, 'email') },
    });
  } catch (error) {
    return toResult(error);
  }
  return { success: 'If an account exists for that email, a reset link is on its way.' };
}

export async function completeLinkAction(
  purpose: 'activate' | 'reset',
  token: string,
  _: FormResult,
  formData: FormData,
): Promise<FormResult> {
  try {
    const session = await sf<CustomerSession>(`/customers/${purpose}`, {
      method: 'POST',
      body: { token, password: str(formData, 'password') },
    });
    await setCustomerToken(session.token, session.expiresAt);
  } catch (error) {
    return toResult(error);
  }
  return { redirectTo: '/account' };
}

/**
 * Opening the emailed link in the browser that signed up: confirms the address and signs in
 * with the password chosen on the sign-up form. `needsPassword` when this browser did not sign
 * up (another device), so the page asks for a password instead.
 */
export async function verifyEmailAction(
  token: string,
): Promise<{ redirectTo?: string; needsPassword?: boolean; error?: string }> {
  const claim = await getSignupClaim();
  if (!claim) return { needsPassword: true };
  try {
    const result = await sf<CustomerSession | { needsPassword: true }>('/customers/verify', {
      method: 'POST',
      body: { token, claim },
    });
    if ('needsPassword' in result) return { needsPassword: true };
    await setCustomerToken(result.token, result.expiresAt);
    await clearSignupClaim();
  } catch (error) {
    if (!(error instanceof StorefrontApiError)) throw error;
    return { error: error.message };
  }
  return { redirectTo: '/account' };
}

/** The signed-in customer's choice about "review your purchase" emails. */
export async function setReviewEmailsAction(enabled: boolean): Promise<void> {
  await sf('/customers/me/review-emails', {
    method: 'PUT',
    customerToken: await getCustomerToken(),
    body: { enabled },
  });
  revalidatePath('/account', 'layout');
}
