import type { Metadata } from 'next';
import { marketingMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { findLegalDoc } from '@/components/landing/legal-data';
import { LegalDocPage } from '@/components/landing/legal-pages';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  return marketingMetadata('/legal/' + (await params).slug);
}

/** One policy (root host only). Unknown slugs are 404s. */
export default async function Page({ params }: Props) {
  await ensurePlanFacts();
  const doc = findLegalDoc((await params).slug);
  if (!doc || !isRootHost(await requestHost())) notFound();
  return <LegalDocPage doc={doc} />;
}
