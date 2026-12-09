import type { ReactNode } from 'react';
import Link from 'next/link';
import { type Command, CommandPalette, CommandPaletteButton } from '@/components/command-palette';
import { Icon } from '@/components/icons';
import { AppShell } from '@/components/app-shell';
import { Alert, buttonClass, formatDateTime } from '@/components/ui';
import { endSupportAccessAction } from '@/app/platform/actions';
import { NotificationsBell } from '@/components/notifications-bell';
import { api } from '@/lib/api';
import { loadNotifications } from '@/lib/notifications';
import { getCurrentUser, getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import type { NavItem } from '@/components/shell-nav';
import { BillingBanner, ClosedStoreNotice } from './store-status';

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const [user, store, notice, notifications] = await Promise.all([
    getCurrentUser(),
    getStore(storeId),
    api<{ adminNotice: string; supportEmail: string }>('/auth/platform-notice'),
    loadNotifications(storeId),
  ]);
  const base = `/s/${store.id}`;
  const storefrontUrl = storefrontUrlFor(store.subdomain);
  const items: NavItem[] = [
    { label: 'Dashboard', icon: 'home', href: base, exact: true },
    {
      label: 'Orders',
      icon: 'orders',
      href: `${base}/orders`,
      badge: notifications?.counts.orders,
      permission: 'orders:read',
      children: [
        { label: 'All orders', href: `${base}/orders` },
        { label: 'Drafts', href: `${base}/orders/drafts` },
        { label: 'Abandoned checkouts', href: `${base}/orders/abandoned` },
        { label: 'Returns', href: `${base}/orders/returns` },
        { label: 'GST returns', href: `${base}/orders/gst` },
      ],
    },
    {
      label: 'Products',
      icon: 'products',
      href: `${base}/products`,
      permission: 'products:read',
      children: [
        { label: 'All products', href: `${base}/products` },
        { label: 'Collections', href: `${base}/collections` },
        { label: 'Inventory', href: `${base}/inventory` },
        { label: 'Purchase orders', href: `${base}/purchase-orders` },
        { label: 'Reviews', href: `${base}/reviews` },
      ],
    },
    {
      label: 'Customers',
      icon: 'customers',
      href: `${base}/customers`,
      badge: notifications?.counts.customers,
      permission: 'customers:read',
      children: [
        { label: 'All customers', href: `${base}/customers` },
        { label: 'Segments', href: `${base}/customers/segments` },
      ],
    },
    {
      label: 'AI insights',
      icon: 'sparkles',
      href: `${base}/ai`,
      permission: 'analytics:read',
    },
    {
      label: 'Discounts',
      icon: 'discounts',
      href: `${base}/discounts`,
      permission: 'discounts:write',
      group: 'Marketing',
    },
    {
      label: 'Gift cards',
      icon: 'giftCards',
      href: `${base}/gift-cards`,
      permission: 'orders:read',
      group: 'Marketing',
    },
    {
      label: 'Online store',
      icon: 'onlineStore',
      href: `${base}/online-store`,
      permission: 'settings:read',
      group: 'Sales channels',
      children: [
        { label: 'Themes', href: `${base}/settings/theme` },
        { label: 'Pages', href: `${base}/online-store/pages` },
        { label: 'Blog', href: `${base}/online-store/blog` },
        { label: 'Navigation', href: `${base}/online-store/navigation` },
        { label: 'Policies', href: `${base}/online-store/policies` },
        { label: 'Preferences', href: `${base}/online-store/preferences` },
        { label: 'Password', href: `${base}/online-store/password` },
      ],
    },
    {
      label: 'Apps',
      icon: 'apps',
      href: `${base}/apps`,
      permission: 'settings:read',
      group: 'Sales channels',
    },
    {
      label: 'Settings',
      icon: 'settings',
      href: `${base}/settings`,
      permission: 'settings:read',
      group: 'Store',
    },
    { label: 'Help & support', icon: 'help', href: `${base}/support`, group: 'Store' },
  ];

  // Command palette (Ctrl/⌘+K): every page the merchant can open, plus common actions.
  const can = (p: (typeof store.permissions)[number]) => store.permissions.includes(p);
  const SHORTCUTS: Record<string, string> = {
    Dashboard: 'g h',
    Orders: 'g o',
    Products: 'g p',
    Inventory: 'g i',
    Collections: 'g l',
    Customers: 'g c',
    Discounts: 'g d',
    Settings: 'g s',
  };
  const settingsPages: [string, string, string][] = [
    ['General', '', 'store name contact currency'],
    ['Payments', '/payments', 'stripe razorpay gateway checkout'],
    ['Shipping', '/shipping', 'rates zones delivery'],
    ['Taxes', '/taxes', 'vat gst'],
    ['Domains', '/domains', 'custom domain dns'],
    ['Locations', '/locations', 'warehouse stock'],
    ['Staff', '/staff', 'team invite permissions'],
    ['Theme', '/theme', 'templates design'],
    ['Currencies', '/currencies', 'multi currency'],
    ['Plan & billing', '/billing', 'subscription invoice'],
    ['Audit log', '/audit-log', 'history activity'],
  ];
  const actions: (Omit<Command, 'group'> & { when: boolean })[] = [
    {
      when: can('products:write'),
      label: 'Add product',
      href: `${base}/products/new`,
      icon: 'plus',
      keywords: 'new create product',
    },
    {
      when: can('products:write'),
      label: 'Create collection',
      href: `${base}/collections/new`,
      icon: 'plus',
      keywords: 'new collection',
    },
    {
      when: can('orders:write'),
      label: 'Create draft order',
      href: `${base}/orders/drafts/new`,
      icon: 'plus',
      keywords: 'new order invoice manual',
    },
    {
      when: can('customers:read'),
      label: 'Create customer segment',
      href: `${base}/customers/segments/new`,
      icon: 'plus',
      keywords: 'new segment audience',
    },
    {
      when: can('settings:read'),
      label: 'Customize theme',
      href: `${base}/settings/theme/editor`,
      icon: 'palette',
      keywords: 'theme editor design storefront',
    },
  ];
  const commands: Command[] = [
    ...items
      .filter((item) => !item.permission || can(item.permission))
      .map((item) => ({
        label: item.label,
        href: item.href,
        icon: item.icon,
        group: 'Go to',
        shortcut: SHORTCUTS[item.label],
      })),
    ...actions.filter((a) => a.when).map(({ when: _when, ...a }) => ({ ...a, group: 'Actions' })),
    ...(can('settings:read')
      ? settingsPages.map(([label, path, keywords]) => ({
          label: `Settings: ${label}`,
          href: `${base}/settings${path}`,
          icon: 'settings' as const,
          group: 'Settings',
          keywords,
        }))
      : []),
    {
      label: 'View storefront',
      href: storefrontUrl,
      icon: 'external',
      group: 'Store',
      external: true,
      keywords: 'shop website preview',
    },
    { label: 'Switch store', href: '/stores', icon: 'selector', group: 'Store' },
    {
      label: 'Account security',
      href: '/account/security',
      icon: 'eye',
      group: 'Store',
      keywords: 'password two-factor 2fa',
    },
  ];

  const switcher = (
    <Link
      href="/stores"
      className="group flex h-9 w-full items-center gap-2 rounded-lg pr-2 pl-1.5 text-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
    >
      <span
        aria-hidden
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-700"
      >
        <Icon name="store" className="h-3.5 w-3.5" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{store.name}</span>
      <Icon name="selector" className="h-4 w-4 text-slate-400 group-hover:text-slate-600" />
      <span className="sr-only">Switch store</span>
    </Link>
  );

  return (
    <>
      <AppShell
        user={user}
        homeHref={base}
        nav={items}
        permissions={store.permissions}
        navLabel="Store"
        actions={
          <>
            <NotificationsBell scope={store.id} base={base} initial={notifications} />
            <CommandPaletteButton />
          </>
        }
        sidebarTop={switcher}
        sidebarFooter={
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900"
          >
            <Icon name="external" className="h-[18px] w-[18px] text-slate-500" />
            View storefront
          </a>
        }
      >
        {store.supportAccessEndsAt ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="flex items-center gap-2">
              <Icon name="shield" className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong className="font-semibold">Support access</strong> · you are in this store as
                platform support until {formatDateTime(store.supportAccessEndsAt)}. Changes are
                recorded under your name in its audit log.
              </span>
            </p>
            <form action={endSupportAccessAction.bind(null, store.id)}>
              <button type="submit" className={buttonClass('secondary', 'sm')}>
                End access
              </button>
            </form>
          </div>
        ) : null}
        {notice.adminNotice ? (
          <div className="mb-6">
            <Alert tone="info">{notice.adminNotice}</Alert>
          </div>
        ) : null}
        {store.status === 'SUSPENDED' ? (
          // The API blocks store data while suspended; explain instead of rendering failing pages.
          <Alert tone="error">
            This store is suspended by the platform. Your storefront is offline and the admin is
            locked. Contact {notice.supportEmail} to resolve this.
          </Alert>
        ) : store.status === 'CLOSED' ? (
          <ClosedStoreNotice store={store} />
        ) : (
          <>
            <BillingBanner store={store} />
            {children}
          </>
        )}
      </AppShell>
      <CommandPalette commands={commands} />
    </>
  );
}
