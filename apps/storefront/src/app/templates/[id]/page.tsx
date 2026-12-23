import type { Metadata } from 'next';
import { marketingMetadata, siteUrl } from '@/lib/seo';
import { notFound, permanentRedirect } from 'next/navigation';
import { TemplateDetail } from '@/components/landing/template-detail';
import { findTemplateIndustry } from '@/components/landing/template-industries';
import { TemplateIndustryPage } from '@/components/landing/template-industry-page';
import { findThemeTemplate } from '@repo/contracts';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isRootHost(await requestHost())) return {};
  const id = (await params).id;
  const metadata = marketingMetadata('/templates/' + id);
  // Single designs are near-identical across ~500 pages: keep them for visitors but let search
  // engines index the industry hubs (`/templates/fashion`) instead.
  if (!findTemplateIndustry(id)) return { ...metadata, robots: { index: false, follow: true } };
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { 'text/markdown': `${siteUrl()}/templates/${id}/index.md` },
    },
  };
}

/** An industry hub (`/templates/fashion`) or one template (root host only). Unknown ids 404. */
export default async function Page({ params }: Props) {
  if (!isRootHost(await requestHost())) notFound();
  const id = (await params).id;
  const industry = findTemplateIndustry(id);
  if (industry) return <TemplateIndustryPage copy={industry} />;
  const item = findThemeTemplate(id);
  if (!item) {
    // A retired design (`kids-mono`): send visitors and search engines to its industry hub.
    const hub = findTemplateIndustry(id.split('-')[0] ?? '');
    if (hub) permanentRedirect(`/templates/${id.split('-')[0]}`);
    notFound();
  }
  return <TemplateDetail template={item} />;
}
