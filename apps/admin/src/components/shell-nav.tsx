'use client';

import type { Permission } from '@repo/contracts';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Icon, type IconName } from './icons';

export interface NavItem {
  label: string;
  href: string;
  icon?: IconName;
  permission?: Permission;
  /** Active only on exactly this path (overview pages whose path prefixes every other page). */
  exact?: boolean;
  /** Items sharing a group render under that heading (in first-seen order). */
  group?: string;
  /** Sub-pages shown indented under the item while it is open. */
  children?: NavItem[];
  /** A count of new items (e.g. orders since the list was last opened); hidden when 0. */
  badge?: number;
}

/** Name of the cookie that remembers a collapsed desktop sidebar (read by the server shell). */
export const SIDEBAR_COOKIE = 'admin_sidebar';

function matches(item: NavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Of `items`, the one whose href best (longest) matches the path, so `/orders/drafts` picks
 * "Drafts" rather than "All orders" (`/orders`). */
function bestMatch(items: NavItem[], pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const item of items) {
    if (matches(item, pathname) && (!best || item.href.length > best.href.length)) best = item;
  }
  return best;
}

function allowed(items: NavItem[], permissions: Permission[] | 'all'): NavItem[] {
  return items
    .filter((i) => !i.permission || permissions === 'all' || permissions.includes(i.permission))
    .map((i) => (i.children ? { ...i, children: allowed(i.children, permissions) } : i));
}

/** The active top-level item and, under it, the active sub-page. */
function activeTrail(items: NavItem[], pathname: string): { top?: NavItem; child?: NavItem } {
  let top: NavItem | undefined;
  let child: NavItem | undefined;
  let bestLen = -1;
  for (const item of items) {
    const own = matches(item, pathname) ? item.href.length : -1;
    const sub = item.children ? bestMatch(item.children, pathname) : undefined;
    const len = Math.max(own, sub ? sub.href.length : -1);
    if (len > bestLen) {
      bestLen = len;
      top = item;
      child = sub;
    }
  }
  return bestLen < 0 ? {} : { top, child };
}

function NavRow({
  item,
  active,
  depth,
  trailing,
}: {
  item: NavItem;
  active: boolean;
  depth: 0 | 1;
  trailing?: ReactNode;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`group/nav flex items-center gap-2.5 rounded-lg text-sm transition-colors ${
        depth === 0 ? 'h-9 px-2.5 font-medium' : 'h-8 px-2.5'
      } ${
        active
          ? 'bg-indigo-50 font-semibold text-indigo-800 inset-ring-1 inset-ring-indigo-600/20'
          : 'text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900'
      }`}
    >
      {item.icon ? (
        <Icon
          name={item.icon}
          className={`h-[18px] w-[18px] ${active ? 'text-indigo-700' : 'text-slate-500 group-hover/nav:text-slate-700'}`}
          strokeWidth={active ? 2 : 1.75}
        />
      ) : null}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge ? (
        <>
          <span
            aria-hidden
            className="grid h-5 min-w-5 place-items-center rounded-full bg-[#b9f69a] px-1.5 text-xs leading-none font-bold text-[#06210f] tabular-nums shadow-[0_0_0_2px_rgba(185,246,154,0.25)]"
          >
            {item.badge > 99 ? '99+' : item.badge}
          </span>
          <span className="sr-only">, {item.badge} new</span>
        </>
      ) : null}
      {trailing}
    </Link>
  );
}

function NavGroupItem({
  item,
  trail,
}: {
  item: NavItem & { children: NavItem[] };
  trail: { top?: NavItem; child?: NavItem };
}) {
  const isTop = trail.top === item;
  // Open while a page in this section is showing, unless the merchant closed it. The parent
  // keys this component on `isTop`, so entering or leaving the section resets that choice.
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? isTop;
  return (
    <div>
      <div className="relative">
        <NavRow
          item={item}
          active={isTop && !trail.child}
          depth={0}
          trailing={<span aria-hidden className="w-5" />}
        />
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${item.label}`}
          onClick={() => setChoice(!open)}
          className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-900/[0.06] hover:text-slate-700"
        >
          <Icon
            name="chevronRight"
            className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
            strokeWidth={2.25}
          />
        </button>
      </div>
      {open ? (
        <div className="mt-px mb-1 ml-[21px] space-y-px border-l border-slate-200 pl-2.5">
          {item.children.map((child) => (
            <NavRow key={child.href} item={child} active={trail.child === child} depth={1} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SideNav({
  items,
  permissions,
  label = 'Main',
}: {
  items: NavItem[];
  /** The viewer's permissions; `'all'` shows every item (platform staff). */
  permissions: Permission[] | 'all';
  label?: string;
}) {
  const pathname = usePathname();
  const visible = allowed(items, permissions);
  const trail = activeTrail(visible, pathname);
  const groups: { name?: string; items: NavItem[] }[] = [];
  for (const item of visible) {
    const last = groups.at(-1);
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  }
  return (
    <nav aria-label={label} className="space-y-5">
      {groups.map((group, index) => (
        <div key={group.name ?? `group-${index}`}>
          {group.name?.trim() ? (
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-[0.09em] text-slate-500 uppercase">
              {group.name}
            </p>
          ) : null}
          <div className="space-y-px">
            {group.items.map((item) =>
              item.children?.length ? (
                <NavGroupItem
                  key={`${item.href}:${trail.top === item}`}
                  item={item as NavItem & { children: NavItem[] }}
                  trail={trail}
                />
              ) : (
                <NavRow key={item.href} item={item} active={trail.top === item} depth={0} />
              ),
            )}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** "Dashboard › Orders › Drafts": the trail to the current page, from the nav itself. */
export function Breadcrumbs({
  items,
  permissions,
}: {
  items: NavItem[];
  permissions: Permission[] | 'all';
}) {
  const pathname = usePathname();
  const visible = allowed(items, permissions);
  const home = visible[0];
  const { top, child } = activeTrail(visible, pathname);
  const crumbs: NavItem[] = [];
  if (home) crumbs.push(home);
  if (top && top !== home) crumbs.push(top);
  if (child && child.label !== top?.label) crumbs.push(child);
  const deeper = (child ?? top) && pathname !== (child ?? top)?.href;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1 && !deeper;
          return (
            <li key={`${i}-${crumb.href}`} className="flex min-w-0 items-center gap-1.5">
              {i > 0 ? (
                <Icon name="chevronRight" className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} />
              ) : null}
              {last ? (
                <span aria-current="page" className="truncate font-medium text-slate-900">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className="truncate text-slate-500 transition-colors hover:text-slate-900"
                >
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Desktop: hides or shows the sidebar and remembers the choice in a cookie. */
export function SidebarToggle({ initiallyCollapsed }: { initiallyCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(initiallyCollapsed);
  return (
    <button
      type="button"
      aria-pressed={collapsed}
      aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
      title={collapsed ? 'Show sidebar' : 'Hide sidebar'}
      onClick={() => {
        const next = !collapsed;
        setCollapsed(next);
        const shell = document.getElementById('admin-shell');
        if (shell) shell.dataset.sidebar = next ? 'collapsed' : 'open';
        document.cookie = `${SIDEBAR_COOKIE}=${next ? 'collapsed' : 'open'}; path=/; max-age=31536000; samesite=lax`;
      }}
      className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-900 md:flex"
    >
      <Icon name="sidebar" className="h-[18px] w-[18px]" />
    </button>
  );
}

/** Phones: the nav sits behind a menu button that opens a full-height drawer. */
export function MobileNav({
  items,
  permissions,
  header,
  footer,
}: {
  items: NavItem[];
  permissions: Permission[] | 'all';
  /** Shown at the top of the drawer (a store switcher, for example). */
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const pathname = usePathname();
  return (
    // Keyed by path so the menu closes after navigating.
    <details key={pathname} className="group/menu md:hidden">
      <summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <Icon name="menu" className="h-4 w-4 group-open/menu:hidden" strokeWidth={2} />
        <Icon name="close" className="hidden h-4 w-4 group-open/menu:block" strokeWidth={2} />
        <span className="sr-only">Menu</span>
      </summary>
      <div className="workspace-rail fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto border-t border-slate-200 px-3 pt-3 pb-8">
        {header ? <div className="mb-4">{header}</div> : null}
        <SideNav items={items} permissions={permissions} />
        {footer ? <div className="mt-5">{footer}</div> : null}
      </div>
    </details>
  );
}

/**
 * A "Search" affordance in the top bar. It is not a global search: it focuses the current
 * page's own search box (marked `data-page-search`) and only appears when the page has one.
 * Pressing "/" does the same.
 */
export function PageSearchButton() {
  const pathname = usePathname();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const find = () => document.querySelector<HTMLInputElement>('[data-page-search]');
    // Defer to after the new page has painted.
    const frame = requestAnimationFrame(() => setAvailable(Boolean(find())));
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const input = find();
      if (!input) return;
      event.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, [pathname]);

  if (!available) return null;
  return (
    <button
      type="button"
      onClick={() => {
        const input = document.querySelector<HTMLInputElement>('[data-page-search]');
        input?.focus();
        input?.select();
      }}
      className="hidden h-8 w-56 items-center gap-2 rounded-lg bg-slate-900/[0.045] px-2.5 text-left text-sm text-slate-500 ring-1 ring-transparent transition hover:bg-white hover:ring-slate-300 lg:flex"
    >
      <Icon name="search" className="h-4 w-4 text-slate-400" strokeWidth={2} />
      <span className="flex-1">Search this page…</span>
      <kbd className="rounded border border-slate-300 bg-white px-1.5 font-sans text-[11px] leading-4 text-slate-500">
        /
      </kbd>
    </button>
  );
}
