import type { MarketingAudience } from '@repo/contracts';

export const AUDIENCES: Record<MarketingAudience, { label: string; description: string }> = {
  checkout_abandoned: {
    label: 'Left plan checkout',
    description: 'Opened a plan checkout in the last 30 days but did not pay',
  },
  not_subscribed: {
    label: 'Not on a paid plan',
    description: 'Have a store, on trial or expired',
  },
  subscribed: { label: 'Paying customers', description: 'Have a store on a paid plan' },
  no_store: { label: 'No store yet', description: 'Signed up but never created a store' },
  all_users: { label: 'All MakeeShop users', description: 'Everyone who confirmed their email' },
  leads: { label: 'Sales leads', description: 'Uploaded contacts who have not signed up' },
};
