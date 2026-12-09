import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GlossaryHub } from '@/components/landing/glossary-pages';
import { requestHost } from '@/lib/api';
import { marketingMetadata } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

export async function generateMetadata(): Promise<Metadata> {
  return isRootHost(await requestHost()) ? marketingMetadata('/glossary') : {};
}

/** The ecommerce glossary (root host only; stores have no such page). */
export default async function Page() {
  if (!isRootHost(await requestHost())) notFound();
  return <GlossaryHub />;
}
