import type { Metadata } from 'next';
import { marketingMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { LegalHubPage } from '@/components/landing/legal-pages';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';

export async function generateMetadata(): Promise<Metadata> {
  return isRootHost(await requestHost()) ? marketingMetadata('/legal') : {};
}

/** The legal hub (root host only). */
export default async function Page() {
  if (!isRootHost(await requestHost())) notFound();
  return <LegalHubPage />;
}
