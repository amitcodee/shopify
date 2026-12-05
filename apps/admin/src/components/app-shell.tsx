import type { CurrentUser, Permission } from '@repo/contracts';
import { cookies } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { logoutAction } from '@/app/(auth)/actions';
import { Icon } from './icons';
import { Logo, LogoMark } from './logo';
import {
  Breadcrumbs,
  MobileNav,
  type NavItem,
  PageSearchButton,
  SIDEBAR_COOKIE,
  SideNav,
  SidebarToggle,
} from './shell-nav';
import { ThemeToggle } from './theme-toggle';

/** The platform's name beside its mark, as the sidebar heading. */
export function Wordmark({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-lg px-1 text-[17px] font-semibold tracking-tight text-slate-900"
    >
      <Logo onDark className="h-9" />
    </Link>
  );
}

function initialOf(text: string): string {
  return (text.trim()[0] ?? '?').toUpperCase();
}

/** Top-right account menu: name and avatar, opening account links and Sign out. */
export function ProfileMenu({ user }: { user: CurrentUser }) {
  const staff = user.platformRole === 'SUPER_ADMIN' || user.platformRole === 'SUPPORT';
  return (
    <details className="group/profile relative">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-lg pr-1 pl-2.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className="hidden max-w-[140px] truncate sm:inline">{user.name || user.email}</span>
        <span
          aria-hidden
          className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
        >
          {initialOf(user.name || user.email)}
        </span>
        <span className="sr-only">Account menu</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-raised">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
        <div className="my-1 border-t border-slate-100" />
        <MenuLink href="/stores" icon="store" label="All stores" />
        {staff ? <MenuLink href="/platform" icon="shield" label="Platform admin" /> : null}
        <MenuLink href="/account/security" icon="eye" label="Account security" />
        <div className="my-1 border-t border-slate-100" />
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 hover:bg-slate-900/[0.04] hover:text-slate-900"
          >
            <Icon name="logout" className="h-4 w-4 text-slate-500" />
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}

function MenuLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: 'store' | 'shield' | 'eye';
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 hover:bg-slate-900/[0.04] hover:text-slate-900"
    >
      <Icon name={icon} className="h-4 w-4 text-slate-500" />
      {label}
    </Link>
  );
}

/**
 * The signed-in frame shared by the store admin and the platform console: a sidebar (brand,
 * optional block, sectioned nav with collapsible groups, footer) beside a rounded content panel
 * whose top bar carries the sidebar toggle, breadcrumbs and the `actions` slot.
 */
export async function AppShell({
  user,
  homeHref,
  nav,
  permissions,
  navLabel,
  sidebarTop,
  sidebarFooter,
  actions,
  children,
}: {
  user: CurrentUser;
  homeHref: string;
  nav: NavItem[];
  permissions: Permission[] | 'all';
  navLabel?: string;
  sidebarTop?: ReactNode;
  sidebarFooter?: ReactNode;
  /** Right side of the top bar, before the theme toggle and account menu. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === 'collapsed';
  return (
    <div
      id="admin-shell"
      data-sidebar={collapsed ? 'collapsed' : 'open'}
      className="min-h-screen bg-canvas"
    >
      <aside className="workspace-rail shell-aside fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 md:flex">
        <div className="mb-4 flex h-16 shrink-0 items-center border-b border-slate-200 px-5">
          <Wordmark href={homeHref} />
        </div>
        {sidebarTop ? <div className="px-3 pb-2">{sidebarTop}</div> : null}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <SideNav items={nav} permissions={permissions} label={navLabel} />
        </div>
        {sidebarFooter ? (
          <div className="space-y-1 border-t border-slate-200 px-3 py-3">{sidebarFooter}</div>
        ) : null}
      </aside>
      <div className="shell-main md:pl-64">
        <div className="min-h-screen bg-canvas">
          {/* No backdrop-filter here: it would trap the fixed mobile drawer inside the header. */}
          <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
            <div className="flex h-14 items-center gap-1.5 px-3 sm:gap-3 sm:px-6">
              <MobileNav
                items={nav}
                permissions={permissions}
                header={sidebarTop}
                footer={sidebarFooter}
              />
              <Link href={homeHref} className="shrink-0 rounded-lg md:hidden">
                <LogoMark className="h-7 w-7" />
                <span className="sr-only">Home</span>
              </Link>
              <SidebarToggle initiallyCollapsed={collapsed} />
              <div className="hidden min-w-0 flex-1 md:block">
                <Breadcrumbs items={nav} permissions={permissions} />
              </div>
              <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
                <PageSearchButton />
                {actions}
                <ThemeToggle />
                <ProfileMenu user={user} />
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
