'use client';

import { usePathname } from 'next/navigation';
import { PageHeader } from '@/components/ui';

/** Each Online store section is its own page in the sidebar, with its own title. */
const SECTIONS = [
  {
    path: '/pages',
    title: 'Pages',
    description: 'About, contact and other content pages on your storefront.',
  },
  {
    path: '/blog',
    title: 'Blog',
    description: 'News, guides and stories that bring shoppers back.',
  },
  {
    path: '/navigation',
    title: 'Navigation',
    description: 'The menus in your storefront header and footer.',
  },
  {
    path: '/policies',
    title: 'Policies',
    description: 'Refund, privacy, shipping and terms pages linked from checkout.',
  },
  {
    path: '/password',
    title: 'Password',
    description: 'Keep your storefront private until you are ready to launch.',
  },
];

export function OnlineStoreHeader({ storeId }: { storeId: string }) {
  const pathname = usePathname();
  const base = `/s/${storeId}/online-store`;
  const section = SECTIONS.find((s) => pathname.startsWith(`${base}${s.path}`));
  return (
    <PageHeader
      title={section?.title ?? 'Online store'}
      description={section?.description ?? 'Your storefront content.'}
    />
  );
}
