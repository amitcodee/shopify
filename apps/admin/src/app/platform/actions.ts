'use server';

import { PLAN_FEATURES, parseMoney } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';
import { supportBody } from '@/lib/support-form';

export async function suspendStoreAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/platform/stores/${storeId}/suspend`, {
      method: 'POST',
      body: { reason: requiredString(formData, 'reason') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform', 'layout');
  return { success: 'Store suspended.' };
}

export async function reactivateStoreAction(storeId: string, _: FormState): Promise<FormState> {
  try {
    await api(`/platform/stores/${storeId}/reactivate`, { method: 'POST' });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath('/platform', 'layout');
  return { success: 'Store reactivated.' };
}

export async function setStorePlanAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/platform/stores/${storeId}/plan`, {
      method: 'PUT',
      body: {
        planId: requiredString(formData, 'planId'),
        // EXPIRED ends a trial at once: the merchant's next subscription is charged right away.
        status: formData.get('status') === 'EXPIRED' ? 'EXPIRED' : 'ACTIVE',
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform', 'layout');
  return {
    success:
      formData.get('status') === 'EXPIRED'
        ? 'Trial ended: the merchant can subscribe now.'
        : 'Plan assigned.',
  };
}

function limit(formData: FormData, key: string): number | null {
  const raw = optionalString(formData, key);
  return raw === undefined ? null : Number.parseInt(raw, 10);
}

export async function savePlanAction(
  planId: string | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const currency = requiredString(formData, 'currency') === 'USD' ? 'USD' : 'INR';
  const price = parseMoney(requiredString(formData, 'price'), currency);
  if (price === null) return { error: 'Enter a valid monthly price.' };
  const yearlyRaw = optionalString(formData, 'priceYearly');
  const priceYearly = yearlyRaw === undefined ? null : parseMoney(yearlyRaw, currency);
  if (yearlyRaw !== undefined && priceYearly === null) {
    return { error: 'Enter a valid yearly price.' };
  }
  const introRaw = optionalString(formData, 'introPrice');
  const introPrice = introRaw === undefined ? null : parseMoney(introRaw, currency);
  if (introRaw !== undefined && introPrice === null) {
    return { error: 'Enter a valid introductory price.' };
  }
  const body = {
    code: requiredString(formData, 'code'),
    name: requiredString(formData, 'name'),
    priceMonthly: price,
    priceYearly,
    currency,
    trialDays: Number.parseInt(requiredString(formData, 'trialDays') || '0', 10),
    introPrice,
    introCycles:
      introPrice === null ? 0 : Number.parseInt(optionalString(formData, 'introCycles') ?? '0', 10),
    razorpayOfferId: optionalString(formData, 'razorpayOfferId') ?? null,
    maxProducts: limit(formData, 'maxProducts'),
    maxStaff: limit(formData, 'maxStaff'),
    maxOrdersPerMonth: limit(formData, 'maxOrdersPerMonth'),
    transactionFeeBps: Math.round(Number(requiredString(formData, 'feePercent') || '0') * 100),
    features: PLAN_FEATURES.filter((f) => formData.get(`feature:${f.key}`) === 'on').map(
      (f) => f.key,
    ),
    active: formData.get('active') === 'on',
    sortOrder: Number.parseInt(requiredString(formData, 'sortOrder') || '0', 10),
  };
  try {
    await api(planId ? `/platform/plans/${planId}` : '/platform/plans', {
      method: planId ? 'PUT' : 'POST',
      body,
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform/plans');
  return { success: 'Plan saved.' };
}

export async function setUserDisabledAction(
  userId: string,
  disabled: boolean,
  _: FormState,
): Promise<FormState> {
  try {
    await api(`/platform/users/${userId}/${disabled ? 'disable' : 'enable'}`, { method: 'POST' });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath('/platform', 'layout');
  return { success: disabled ? 'User disabled.' : 'User enabled.' };
}

export async function savePlatformSettingsAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api('/platform/settings', {
      method: 'PUT',
      body: {
        signupsEnabled: formData.get('signupsEnabled') === 'on',
        supportEmail: requiredString(formData, 'supportEmail'),
        adminNotice: requiredString(formData, 'adminNotice'),
        legalName: requiredString(formData, 'legalName'),
        registeredAddress: requiredString(formData, 'registeredAddress'),
        gstin: requiredString(formData, 'gstin'),
        supportPhone: requiredString(formData, 'supportPhone'),
        grievanceOfficerName: requiredString(formData, 'grievanceOfficerName'),
        grievanceOfficerEmail: requiredString(formData, 'grievanceOfficerEmail'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform/settings');
  return { success: 'Platform settings saved.' };
}

/** Starts a support access grant for the store, then opens its admin. */
export async function startSupportAccessAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/platform/stores/${storeId}/support-access`, {
      method: 'POST',
      body: { reason: requiredString(formData, 'reason') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  redirect(`/s/${storeId}`);
}

/** Ends the caller's support access to the store and returns to its platform page. */
export async function endSupportAccessAction(storeId: string): Promise<void> {
  await api(`/platform/stores/${storeId}/support-access`, { method: 'DELETE' });
  revalidatePath('/platform', 'layout');
  redirect(`/platform/stores/${storeId}`);
}

export async function replySupportTicketAction(
  ticketId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const internal = formData.get('internal') === 'on';
  try {
    const body = supportBody(formData, ['body', 'status']);
    if (internal) body.append('internal', 'true');
    await api(`/platform/support/tickets/${ticketId}/messages`, { method: 'POST', body });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform/support', 'layout');
  return { success: internal ? 'Internal note added.' : 'Reply sent to the merchant.' };
}

export async function updateSupportTicketAction(
  ticketId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const assignee = requiredString(formData, 'assignedToId');
  try {
    await api(`/platform/support/tickets/${ticketId}`, {
      method: 'PATCH',
      body: {
        status: optionalString(formData, 'status'),
        priority: optionalString(formData, 'priority'),
        assignedToId: assignee === '' ? null : assignee,
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform/support', 'layout');
  return { success: 'Ticket updated.' };
}
