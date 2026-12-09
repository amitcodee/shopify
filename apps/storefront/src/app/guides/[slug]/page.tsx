import type { Metadata } from 'next';
import { marketingMetadata, siteUrl } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { GuidePage } from '@/components/landing/guides-pages';
import { findGuide } from '@/components/landing/guides-data';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  await ensurePlanFacts();
  const path = '/guides/' + (await params).slug;
  const meta = marketingMetadata(path);
  if (!findGuide((await params).slug) || !meta.alternates) return meta;
  return {
    ...meta,
    alternates: { ...meta.alternates, types: { 'text/markdown': `${siteUrl()}${path}/index.md` } },
  };
}

/** One guide (root host only). Unknown ids are 404s. */
export default async function Page({ params }: Props) {
  await ensurePlanFacts();
  const item = findGuide((await params).slug);
  if (!item || !isRootHost(await requestHost())) notFound();
  return <GuidePage guide={item} />;
}
