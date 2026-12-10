'use server';

import { type OrderBulkResult, parseMoney } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import { type FormState, optionalString, toFormState } from '@/lib/form';

const path = (storeId: string, orderId: string) => `/s/${storeId}/orders/${orderId}`;

export async function fulfillAction(
  storeId: string,
  orderId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/fulfillments`, {
      method: 'POST',
      body: {
        trackingCompany: optionalString(formData, 'trackingCompany'),
        trackingNumber: optionalString(formData, 'trackingNumber'),
        trackingUrl: optionalString(formData, 'trackingUrl'),
        notifyCustomer: formData.get('notifyCustomer') === 'on',
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Order fulfilled.' };
}

export async function deliveryAction(
  storeId: string,
  orderId: string,
  fulfillmentId: string,
  status: 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'RETURNED' | 'IN_TRANSIT',
  _: FormState,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/fulfillments/${fulfillmentId}/delivery`, {
      method: 'POST',
      body: { status, notifyCustomer: true },
    });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Delivery status updated.' };
}

export async function refundAction(
  storeId: string,
  orderId: string,
  currency: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const amount = parseMoney(String(formData.get('amount') ?? ''), currency);
  if (amount === null || amount <= 0) return { error: 'Enter a valid refund amount.' };
  const restock = formData
    .getAll('restockLine')
    .map(String)
    .map((lineId) => ({ lineId, quantity: Number(formData.get(`restockQty-${lineId}`) ?? 0) }))
    .filter((r) => Number.isInteger(r.quantity) && r.quantity > 0);
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/refunds`, {
      method: 'POST',
      body: {
        amount,
        reason: optionalString(formData, 'reason'),
        restock,
        // One key per rendering of the form: a double submit or retry refunds once.
        idempotencyKey: optionalString(formData, 'idempotencyKey'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Refund issued.' };
}

export async function recordCashAction(storeId: string, orderId: string): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/cash-collected`, { method: 'POST' });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Cash recorded. The order is now paid.' };
}

export async function cancelOrderAction(storeId: string, orderId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/orders/${orderId}/cancel`, {
    method: 'POST',
    body: { reason: 'OTHER', restock: true, refund: true },
  });
  revalidatePath(path(storeId, orderId));
}

/** Sandbox only: the shopper's "bank" opens or decides a chargeback on the order. */
export async function sandboxDisputeAction(
  storeId: string,
  orderId: string,
  status: 'NEEDS_RESPONSE' | 'WON' | 'LOST',
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/payments/sandbox-dispute`, {
      method: 'POST',
      body: { orderId, status },
    });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Done.' };
}

export async function bulkOrdersAction(
  storeId: string,
  input: {
    orderIds: string[];
    action: 'fulfill' | 'deliver' | 'addTag' | 'removeTag';
    tag: string;
    notify: boolean;
  },
): Promise<{ ok?: OrderBulkResult; error?: string }> {
  try {
    const ok = await api<OrderBulkResult>(`/admin/stores/${storeId}/orders/bulk`, {
      method: 'POST',
      body: {
        orderIds: input.orderIds,
        action: input.action,
        ...(input.tag.trim() ? { tag: input.tag.trim() } : {}),
        notifyCustomer: input.notify,
      },
    });
    revalidatePath(`/s/${storeId}/orders`);
    return { ok };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function saveOrderTagsAction(
  storeId: string,
  orderId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/tags`, {
      method: 'PUT',
      body: { tags: String(formData.get('tags') ?? '') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Tags saved.' };
}

export async function addOrderCommentAction(
  storeId: string,
  orderId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/orders/${orderId}/comments`, {
      method: 'POST',
      body: { message: String(formData.get('message') ?? '') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(path(storeId, orderId));
  return { success: 'Note added.' };
}
