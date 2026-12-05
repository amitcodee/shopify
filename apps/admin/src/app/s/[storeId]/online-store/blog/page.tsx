import {
  type BlogPost,
  blogBlocksToText,
  readingMinutes,
  seoChecks,
  seoScore,
  wordCount,
} from '@repo/contracts';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { Badge, ButtonLink, EmptyState, formatDateTime, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';

const TONES = { draft: 'gray', scheduled: 'blue', published: 'green' } as const;

function scoreOf(p: BlogPost) {
  return seoScore(seoChecks({ ...p, blocks: p.blocks }));
}

function ScorePill({ score }: { score: number }) {
  const tone =
    score >= 80
      ? 'bg-green-50 text-green-700 ring-green-600/20'
      : score >= 50
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
        : 'bg-red-50 text-red-700 ring-red-600/20';
  return (
    <span
      className={`inline-flex min-w-10 justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${tone}`}
      title="SEO & AI readiness score"
    >
      {score}
    </span>
  );
}

export default async function BlogPostsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, posts] = await Promise.all([
    getStore(storeId),
    api<BlogPost[]>(`/admin/stores/${encodeURIComponent(storeId)}/blog-posts`),
  ]);
  const base = `/s/${storeId}/online-store/blog`;
  const canWrite = store.permissions.includes('themes:write');
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">
          Articles help shoppers find you on Google and get your store quoted by ChatGPT, Gemini and
          other AI assistants. Each post gets structured data, a sitemap entry, an RSS feed and a
          Markdown copy for AI.
        </p>
        {canWrite ? (
          <ButtonLink href={`${base}/new`}>
            <Icon name="pencil" className="-ml-0.5 h-4 w-4" /> Write post
          </ButtonLink>
        ) : null}
      </div>
      {posts.length === 0 ? (
        <EmptyState
          title="Write your first post"
          description="Guides, care tips, comparisons and stories bring in shoppers who are still deciding. The editor scores each post for Google and AI answers as you write."
        />
      ) : (
        <Table head={['Post', 'Status', 'SEO & AI', 'Length', 'Published']}>
          {posts.map((p) => {
            const words = wordCount(blogBlocksToText(p.blocks) || p.body);
            return (
              <tr key={p.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    {p.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- uploaded media
                      <img
                        src={p.coverImageUrl}
                        alt=""
                        className="h-10 w-16 rounded-md object-cover"
                      />
                    ) : (
                      <span className="grid h-10 w-16 place-items-center rounded-md bg-slate-100">
                        <Icon name="book" className="h-4 w-4 text-slate-400" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link
                        href={`${base}/${p.id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {p.title}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        /blog/{p.handle}
                        {p.focusKeyword ? ` · “${p.focusKeyword}”` : ''}
                        {p.noindex ? ' · hidden from search' : ''}
                      </p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <Badge tone={TONES[p.status]}>{p.status}</Badge>
                </Td>
                <Td>
                  <ScorePill score={scoreOf(p)} />
                </Td>
                <Td>
                  <span className="text-sm text-slate-600 tabular-nums">
                    {words.toLocaleString()} words · {readingMinutes(words)} min
                  </span>
                </Td>
                <Td>{p.publishedAt ? formatDateTime(p.publishedAt) : '—'}</Td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
