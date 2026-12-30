'use client';

import type { Permission } from '@repo/contracts';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons';
import { usePathname } from 'next/navigation';

interface Tab {
  label: string;
  path: string;
  /** Shown under the label on wide screens; hidden from the link's accessible name. */
  description: string;
  group: string;
  icon: IconName;
  permission?: Permission;
}

const TABS: Tab[] = [
  {
    label: 'General',
    path: '',
    icon: 'store',
    description: 'Name, contact, currency',
    group: 'Store',
  },
  {
    label: 'Domains',
    path: '/domains',
    icon: 'globe',
    description: 'Your web address',
    group: 'Store',
    permission: 'settings:read',
  },
  {
    label: 'Locations',
    path: '/locations',
    icon: 'mapPin',
    description: 'Where you keep stock',
    group: 'Store',
    permission: 'settings:read',
  },
  {
    label: 'Staff',
    path: '/staff',
    icon: 'users',
    description: 'Team access and roles',
    group: 'Store',
    permission: 'settings:read',
  },
  {
    label: 'Theme',
    path: '/theme',
    icon: 'palette',
    description: 'Templates and design',
    group: 'Storefront',
    permission: 'settings:read',
  },
  {
    label: 'Currencies',
    path: '/currencies',
    icon: 'coins',
    description: 'Prices shoppers see',
    group: 'Storefront',
    permission: 'settings:read',
  },
  {
    label: 'Payments',
    path: '/payments',
    icon: 'card',
    description: 'Providers and payouts',
    group: 'Checkout',
    permission: 'settings:read',
  },
  {
    label: 'Shipping',
    path: '/shipping',
    icon: 'truck',
    description: 'Zones and rates',
    group: 'Checkout',
    permission: 'settings:read',
  },
  {
    label: 'Courier updates',
    path: '/courier-updates',
    icon: 'truck',
    description: 'Automatic delivery status',
    group: 'Checkout',
    permission: 'settings:read',
  },
  {
    label: 'WhatsApp',
    path: '/whatsapp',
    icon: 'mobile',
    description: 'Order updates to customers',
    group: 'Checkout',
    permission: 'settings:read',
  },
  {
    label: 'Taxes',
    path: '/taxes',
    icon: 'percent',
    description: 'Rates by country',
    group: 'Checkout',
    permission: 'settings:read',
  },
  {
    label: 'Plan & billing',
    path: '/billing',
    icon: 'receipt',
    description: 'Subscription and invoices',
    group: 'Account',
    permission: 'settings:read',
  },
  {
    label: 'Developer',
    path: '/developer',
    icon: 'code',
    description: 'API tokens and webhooks',
    group: 'Account',
    permission: 'settings:write',
  },
  {
    label: 'Audit log',
    path: '/audit-log',
    icon: 'activity',
    description: 'Who changed what',
    group: 'Account',
    permission: 'settings:read',
  },
];

/** Settings sections: a left column with descriptions on desktop, a scrolling strip on phones. */
export function SettingsTabs({
  storeId,
  permissions,
}: {
  storeId: string;
  permissions: Permission[];
}) {
  const pathname = usePathname();
  const base = `/s/${storeId}/settings`;
  const tabs = TABS.filter((tab) => !tab.permission || permissions.includes(tab.permission)).map(
    (tab) => {
      const href = `${base}${tab.path}`;
      return {
        ...tab,
        href,
        active: tab.path === '' ? pathname === base : pathname.startsWith(href),
      };
    },
  );
  const groups = [...new Set(tabs.map((t) => t.group))];
  return (
    <nav aria-label="Settings" className="min-w-0">
      {/* Phones and tablets: one scrollable row. */}
      <div className="scrollbar-none -mx-4 overflow-x-auto px-4 lg:hidden">
        <div className="flex min-w-max gap-1.5 pb-1">
          {tabs.map((tab) => (
            <Link
              key={tab.path}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium whitespace-nowrap ring-1 transition-colors ${
                tab.active
                  ? 'bg-slate-900 text-white ring-slate-900'
                  : 'bg-white text-slate-600 ring-slate-200 hover:text-slate-900'
              }`}
            >
              <Icon name={tab.icon} className="h-3.5 w-3.5" />
              {tab.label}
            </Link>
          ))}
        </div>
      </div>
      {/* Desktop: grouped column in a panel. */}
      <div className="hidden rounded-2xl border border-slate-200/90 bg-white p-2 shadow-card lg:block">
        {groups.map((group, gi) => (
          <div key={group} className={gi ? 'mt-2 border-t border-slate-100 pt-2' : ''}>
            <p className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-[0.08em] text-slate-400 uppercase">
              {group}
            </p>
            <div className="space-y-0.5">
              {tabs
                .filter((tab) => tab.group === group)
                .map((tab) => (
                  <Link
                    key={tab.path}
                    href={tab.href}
                    aria-current={tab.active ? 'page' : undefined}
                    className={`group/tab flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors ${
                      tab.active ? 'bg-slate-900/[0.05]' : 'hover:bg-slate-900/[0.035]'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                        tab.active
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-500 group-hover/tab:text-slate-800'
                      }`}
                    >
                      <Icon
                        name={tab.icon}
                        className="h-4 w-4"
                        strokeWidth={tab.active ? 2 : 1.75}
                      />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block truncate text-[13px] leading-5 font-medium ${
                          tab.active ? 'text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {tab.label}
                      </span>
                      <span
                        aria-hidden
                        className="block truncate text-[11.5px] leading-4 text-slate-500"
                      >
                        {tab.description}
                      </span>
                    </span>
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
