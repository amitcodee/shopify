import type { Metadata } from 'next';
import { marketingMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { TemplateDetail } from '@/components/landing/template-detail';
import { findThemeTemplate } from '@repo/contracts';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  return marketingMetadata('/templates/' + (await params).id);
}

/** One template (root host only). Unknown ids are 404s. */
export default async function Page({ params }: Props) {
  const item = findThemeTemplate((await params).id);
  if (!item || !isRootHost(await requestHost())) notFound();
  return <TemplateDetail template={item} />;
}
