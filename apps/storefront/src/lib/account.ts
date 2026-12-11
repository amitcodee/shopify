import 'server-only';
import type { CustomerAccount } from '@repo/contracts';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { sf, StorefrontApiError } from '@/lib/api';
import { getCustomerToken } from '@/lib/shop';

/**
 * The signed-in customer's account, once per request (the account layout and page share it).
 * Sends the shopper to sign in when there is no live session.
 */
export const requireAccount = cache(
  async (withOrders = false): Promise<{ account: CustomerAccount; customerToken: string }> => {
    const customerToken = await getCustomerToken();
    if (!customerToken) redirect('/account/login');
    try {
      // Without orders unless the page lists them: the name and counts are a cheap read.
      const account = await sf<CustomerAccount>(
        withOrders ? '/customers/me' : '/customers/me?orders=0',
        { customerToken },
      );
      return { account, customerToken };
    } catch (error) {
      if (error instanceof StorefrontApiError && error.status === 401) {
        redirect('/account/login');
      }
      throw error;
    }
  },
);

/** One word for where an order is, for lists and badges. */
export function orderStage(o: {
  status: string;
  financialStatus: string;
  fulfillmentStatus: string;
  deliveryStatus?: string | null;
}): { label: string; tone: 'green' | 'amber' | 'zinc' | 'red' | 'blue' } {
  if (o.status === 'CANCELLED') return { label: 'Cancelled', tone: 'red' };
  if (o.financialStatus === 'REFUNDED') return { label: 'Refunded', tone: 'zinc' };
  if (o.deliveryStatus === 'DELIVERED') return { label: 'Delivered', tone: 'green' };
  if (o.deliveryStatus === 'RETURNED') return { label: 'Returned', tone: 'zinc' };
  if (o.deliveryStatus === 'OUT_FOR_DELIVERY') return { label: 'Out for delivery', tone: 'blue' };
  if (o.fulfillmentStatus === 'FULFILLED') return { label: 'Shipped', tone: 'blue' };
  return { label: 'Processing', tone: 'amber' };
}

export const TONES: Record<ReturnType<typeof orderStage>['tone'], string> = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  red: 'bg-red-50 text-red-800 ring-red-200',
  blue: 'bg-sky-50 text-sky-800 ring-sky-200',
};

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
}
