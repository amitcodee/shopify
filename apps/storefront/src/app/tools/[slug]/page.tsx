import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findTool } from '@/components/landing/tools-data';
import { ToolPage } from '@/components/landing/tools-pages';
import { requestHost } from '@/lib/api';
import { marketingMetadata, siteUrl } from '@/lib/seo';
import { isRootHost } from '@/lib/shop';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  const path = `/tools/${(await params).slug}`;
  const meta = marketingMetadata(path);
  if (!findTool((await params).slug) || !meta.alternates) return meta;
  return {
    ...meta,
    alternates: { ...meta.alternates, types: { 'text/markdown': `${siteUrl()}${path}/index.md` } },
  };
}

/** One calculator (root host only). Unknown tools are 404s. */
export default async function Page({ params }: Props) {
  const tool = findTool((await params).slug);
  if (!tool || !isRootHost(await requestHost())) notFound();
  return <ToolPage tool={tool} />;
}
