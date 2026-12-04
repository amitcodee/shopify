import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import type { NavItem } from '@/components/shell-nav';
import { Badge } from '@/components/ui';
import { getCurrentUser } from '@/lib/session';

const ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: 'home', href: '/platform', exact: true, group: 'Platform' },
  { label: 'Store management', icon: 'store', href: '/platform/stores', group: 'Platform' },
  { label: 'Users', icon: 'users', href: '/platform/users', group: 'Platform' },
  { label: 'Support tickets', icon: 'help', href: '/platform/support', group: 'Platform' },
  { label: 'Products', icon: 'products', href: '/platform/products', group: 'Commerce' },
  { label: 'Orders', icon: 'orders', href: '/platform/orders', group: 'Commerce' },
  { label: 'Customers', icon: 'customers', href: '/platform/customers', group: 'Commerce' },
  { label: 'Plans', icon: 'layers', href: '/platform/plans', group: 'Billing' },
  { label: 'Payments', icon: 'receipt', href: '/platform/payments', group: 'Billing' },
  { label: 'Settings', icon: 'settings', href: '/platform/settings', group: 'System' },
  { label: 'System health', icon: 'activity', href: '/platform/system', group: 'System' },
  { label: 'Audit log', icon: 'clock', href: '/platform/audit', group: 'System' },
];

/** Platform console. The API independently enforces platform roles on every request. */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user.platformRole !== 'SUPER_ADMIN' && user.platformRole !== 'SUPPORT') notFound();
  return (
    <AppShell
      user={user}
      homeHref="/platform"
      nav={ITEMS}
      permissions="all"
      navLabel="Platform"
      actions={
        <span className="hidden sm:inline-flex">
          <Badge tone={user.platformRole === 'SUPER_ADMIN' ? 'green' : 'blue'}>
            {user.platformRole === 'SUPER_ADMIN' ? 'Super admin' : 'Support'}
          </Badge>
        </span>
      }
    >
      {children}
    </AppShell>
  );
}
