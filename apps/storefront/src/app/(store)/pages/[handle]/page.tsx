import type { StorefrontPage } from '@repo/contracts';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PlainText } from '@/components/content';
import { isNotFound, sf } from '@/lib/api';
import { storeOrigin } from '@/lib/shop';

async function getPage(handle: string): Promise<StorefrontPage | null> {
  try {
    return await sf<StorefrontPage>(`/pages/${encodeURIComponent(handle)}`);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const page = await getPage((await params).handle);
  if (!page) return {};
  const description = page.body?.slice(0, 160).replace(/\s+/g, ' ').trim() || undefined;
  const canonical = `${await storeOrigin()}/pages/${page.handle}`;
  return {
    title: page.title,
    description,
    alternates: { canonical },
    openGraph: { type: 'website', url: canonical, title: page.title, description },
    twitter: { card: 'summary', title: page.title, description },
  };
}

export default async function ContentPage({ params }: { params: Promise<{ handle: string }> }) {
  const page = await getPage((await params).handle);
  if (!page) notFound();
  return (
    <article>
      <h1 className="page-title t-title mb-8">{page.title}</h1>
      <PlainText body={page.body} />
    </article>
  );
}
