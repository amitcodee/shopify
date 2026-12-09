import {
  type Collection,
  type Menu,
  type MenuLink,
  type Page,
  type Paginated,
  POLICY_KINDS,
  POLICY_TITLES,
  type ProductListItem,
} from '@repo/contracts';
import { ActionForm, SubmitButton } from '@/components/form';
import { Card } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import { resetMenuAction, saveMenuAction } from '../actions';
import { type BuilderNode, MenuBuilder } from './menu-builder';

const MENU_INFO: Record<Menu['handle'], { title: string; description: string }> = {
  main: {
    title: 'Main menu',
    description:
      'Links in the storefront header, with dropdowns and mega menus. Until you save it, the header shows “Shop all” and your collections.',
  },
  footer: {
    title: 'Footer menu',
    description:
      'Links in the storefront footer. Published policies are always listed after these.',
  },
};

function targetValue(link: MenuLink): string {
  switch (link.type) {
    case 'collection':
    case 'product':
    case 'page':
      return `${link.type}:${link.handle}`;
    case 'policy':
      return `policy:${link.kind}`;
    default:
      return link.type;
  }
}

/** A saved menu item as a builder row (destination select value plus custom URL). */
function toNode(item: {
  title: string;
  link: MenuLink;
  children?: { title: string; link: MenuLink; children?: { title: string; link: MenuLink }[] }[];
}): BuilderNode {
  return {
    title: item.title,
    target: targetValue(item.link),
    url: item.link.type === 'url' ? item.link.url : '',
    children: (item.children ?? []).map(toNode),
  };
}

export default async function NavigationPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const base = `/admin/stores/${storeId}`;
  const [store, menus, collections, pages, products] = await Promise.all([
    getStore(storeId),
    api<Menu[]>(`${base}/menus`),
    api<Collection[]>(`${base}/collections`),
    api<Page[]>(`${base}/pages`),
    api<Paginated<ProductListItem>>(`${base}/products`, { query: { pageSize: 100 } }),
  ]);
  const canWrite = store.permissions.includes('themes:write');

  const targets: { group: string; options: { value: string; label: string }[] }[] = [
    {
      group: 'Store',
      options: [
        { value: 'home', label: 'Home page' },
        { value: 'catalog', label: 'All products' },
        { value: 'search', label: 'Search' },
        { value: 'blog', label: 'Blog' },
        { value: 'url', label: 'Custom URL…' },
        { value: 'none', label: 'No link (only opens its dropdown)' },
      ],
    },
    {
      group: 'Collections',
      options: collections.map((c) => ({ value: `collection:${c.handle}`, label: c.title })),
    },
    { group: 'Pages', options: pages.map((p) => ({ value: `page:${p.handle}`, label: p.title })) },
    {
      group: 'Policies',
      options: POLICY_KINDS.map((k) => ({ value: `policy:${k}`, label: POLICY_TITLES[k] })),
    },
    {
      group: 'Products',
      options: products.items.map((p) => ({ value: `product:${p.handle}`, label: p.title })),
    },
  ].filter((g) => g.options.length > 0);

  return (
    <div className="space-y-6">
      {menus.map((menu) => {
        const info = MENU_INFO[menu.handle];
        return (
          <Card key={menu.handle} title={info.title} description={info.description}>
            <ActionForm
              action={saveMenuAction.bind(null, storeId, menu.handle)}
              className="space-y-3"
            >
              {/* Remount the builder (not the form, which holds the result message) after a save. */}
              <fieldset key={JSON.stringify(menu.items)} disabled={!canWrite}>
                <legend className="sr-only">{info.title} links</legend>
                <MenuBuilder
                  initial={menu.items.map(toNode)}
                  targets={targets.map((g) => ({ label: g.group, options: g.options }))}
                  collections={collections
                    .filter((c) => c.published)
                    .map((c) => ({ title: c.title, handle: c.handle }))}
                  allowDropdowns={menu.handle === 'main'}
                  disabled={!canWrite}
                />
              </fieldset>
              <p className="text-xs text-slate-500">
                {menu.handle === 'main'
                  ? 'Drag rows to reorder. “Add dropdown” makes a menu of your own links (pages, products, policies, any URL); “Sub-link” adds one more, and › moves the row into the dropdown above. A dropdown link with links of its own becomes a column of a mega menu. '
                  : 'Drag rows to reorder. '}
                Links to hidden collections, draft products or unpublished pages are not shown.
              </p>
              {canWrite ? (
                <SubmitButton variant="secondary">Save {info.title.toLowerCase()}</SubmitButton>
              ) : null}
            </ActionForm>
            {canWrite && menu.customized ? (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <ConfirmButton
                  action={resetMenuAction.bind(null, storeId, menu.handle)}
                  label="Reset to default"
                  confirmLabel="Yes, reset menu"
                />
              </div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
