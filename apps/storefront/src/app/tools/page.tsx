import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolsHub } from '@/components/landing/tools-pages';
import { requestHost } from '@/lib/api';
import { marketingMetadata } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export async function generateMetadata(): Promise<Metadata> {
  return isRootHost(await requestHost()) ? marketingMetadata('/tools') : {};
}

/** Free calculators for sellers (root host only; stores have no such page). */
export default async function Page() {
  if (!isRootHost(await requestHost())) notFound();
  return <ToolsHub />;
}
