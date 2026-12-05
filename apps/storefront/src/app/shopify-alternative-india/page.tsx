import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopifyAlternativePage } from '@/components/landing/shopify-alternative';
import { requestHost } from '@/lib/api';
import { marketingMetadata } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export async function generateMetadata(): Promise<Metadata> {
  return isRootHost(await requestHost()) ? marketingMetadata('/shopify-alternative-india') : {};
}

export default async function Page() {
  if (!isRootHost(await requestHost())) notFound();
  return <ShopifyAlternativePage />;
}
