import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findGlossaryTerm } from '@/components/landing/glossary-data';
import { GlossaryTermPage } from '@/components/landing/glossary-pages';
import { requestHost } from '@/lib/api';
import { marketingMetadata, siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  const path = `/glossary/${(await params).slug}`;
  const meta = marketingMetadata(path);
  if (!findGlossaryTerm((await params).slug) || !meta.alternates) return meta;
  return {
    ...meta,
    alternates: { ...meta.alternates, types: { 'text/markdown': `${siteUrl()}${path}/index.md` } },
  };
}

/** One glossary term (root host only). Unknown terms are 404s. */
export default async function Page({ params }: Props) {
  const term = findGlossaryTerm((await params).slug);
  if (!term || !isRootHost(await requestHost())) notFound();
  return <GlossaryTermPage term={term} />;
}
