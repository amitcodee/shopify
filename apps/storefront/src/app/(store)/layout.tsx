import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { requestHost } from '@/lib/api';
import { getShop, isRootHost } from '@/lib/shop';

/** Store routes stay private to stores, except the platform's public editorial blog. */
export default async function StoreLayout({ children }: { children: ReactNode }) {
  if (await getShop()) return children;
  const [host, requestHeaders] = await Promise.all([requestHost(), headers()]);
  const path = requestHeaders.get('x-pathname') ?? '/';
  if (isRootHost(host) && (path === '/blog' || path.startsWith('/blog/'))) return children;
  notFound();
}
