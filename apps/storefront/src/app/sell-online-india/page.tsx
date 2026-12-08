import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SellOnlineIndiaPage } from '@/components/landing/sell-online-india';
import { requestHost } from '@/lib/api';
import { marketingMetadata } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export async function generateMetadata(): Promise<Metadata> {
  return isRootHost(await requestHost()) ? marketingMetadata('/sell-online-india') : {};
}

export default async function Page() {
  if (!isRootHost(await requestHost())) notFound();
  return <SellOnlineIndiaPage />;
}
