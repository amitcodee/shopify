import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { Icon } from '@/components/icons';
import type { NavItem } from '@/components/shell-nav';
import { Badge, buttonClass } from '@/components/ui';
import { NotificationsBell } from '@/components/notifications-bell';
import { loadNotifications } from '@/lib/notifications';
import { getCurrentUser } from '@/lib/session';

const ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: 'home', href: '/platform', exact: true, group: 'Platform' },
  { label: 'Store management', icon: 'store', href: '/platform/stores', group: 'Platform' },
  { label: 'Users', icon: 'users', href: '/platform/users', group: 'Platform' },
  { label: 'Sales leads', icon: 'inbox', href: '/platform/leads', group: 'Platform' },
  { label: 'Email marketing', icon: 'mail', href: '/platform/marketing', group: 'Platform' },
  { label: 'Support tickets', icon: 'help', href: '/platform/support', group: 'Platform' },
  { label: 'Products', icon: 'products', href: '/platform/products', group: 'Commerce' },
  { label: 'Orders', icon: 'orders', href: '/platform/orders', group: 'Commerce' },
  { label: 'Customers', icon: 'customers', href: '/platform/customers', group: 'Commerce' },
  { label: 'Plans', icon: 'layers', href: '/platform/plans', group: 'Billing' },
  { label: 'Invoices', icon: 'receipt', href: '/platform/invoices', group: 'Billing' },
  { label: 'Payments', icon: 'card', href: '/platform/payments', group: 'Billing' },
  { label: 'Settings', icon: 'settings', href: '/platform/settings', group: 'System' },
  { label: 'System health', icon: 'activity', href: '/platform/system', group: 'System' },
  { label: 'Audit log', icon: 'clock', href: '/platform/audit', group: 'System' },
];

/** Platform console. The API independently enforces platform roles on every request. */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user.platformRole !== 'SUPER_ADMIN' && user.platformRole !== 'SUPPORT') notFound();
  // The API refuses every platform route until staff turn on 2FA; say so instead of failing.
  const needs2fa = user.platformTwoFactorRequired === true && !user.twoFactorEnabled;
  const notifications = needs2fa ? null : await loadNotifications('platform');
  const badges: Record<string, number | undefined> = {
    '/platform/stores': notifications?.counts.stores,
    '/platform/users': notifications?.counts.users,
    '/platform/support': notifications?.counts.tickets,
    '/platform/orders': notifications?.counts.orders,
    '/platform/customers': notifications?.counts.customers,
  };
  const nav = ITEMS.map((item) => ({ ...item, badge: badges[item.href] }));
  return (
    <AppShell
      user={user}
      homeHref="/platform"
      nav={nav}
      permissions="all"
      navLabel="Platform"
      actions={
        <>
          {needs2fa ? null : (
            <NotificationsBell scope="platform" base="/platform" initial={notifications} />
          )}
          <span className="hidden sm:inline-flex">
            <Badge tone={user.platformRole === 'SUPER_ADMIN' ? 'green' : 'blue'}>
              {user.platformRole === 'SUPER_ADMIN' ? 'Super admin' : 'Support'}
            </Badge>
          </span>
        </>
      }
    >
      {needs2fa ? <TwoFactorRequired /> : children}
    </AppShell>
  );
}

function TwoFactorRequired() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-card">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-amber-600">
          <Icon name="shield" className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">
          Turn on two-factor authentication
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The platform console can see every store, so it needs a code from your authenticator app
          as well as your password. Set it up once and every page here opens.
        </p>
        <a href="/account/security" className={`${buttonClass('primary')} mt-6`}>
          Set up two-factor authentication
        </a>
      </div>
    </div>
  );
}
