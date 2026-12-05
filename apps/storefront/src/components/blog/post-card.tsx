import type { BlogPostCard } from '@repo/contracts';
import Link from 'next/link';

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

/** A blog post as a card: cover, date and reading time, title, summary. The title link covers it. */
export function PostCard({ post, priority }: { post: BlogPostCard; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col">
      {post.coverImageUrl ? (
        <div className="mb-5 overflow-hidden rounded-xl bg-zinc-100">
          {/* eslint-disable-next-line @next/next/no-img-element -- merchant upload, any size */}
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt}
            loading={priority ? 'eager' : 'lazy'}
            className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : (
        <div className="mb-5 border-t border-zinc-900" />
      )}
      <p className="eyebrow text-zinc-500">
        <time dateTime={post.publishedAt}>{shortDate(post.publishedAt)}</time>
        {` · ${post.readingMinutes} min read`}
      </p>
      <h3 className="t-title mt-3 text-2xl break-words">
        <Link
          href={`/blog/${post.handle}`}
          className="decoration-1 underline-offset-4 after:absolute after:inset-0 group-hover:underline"
        >
          {post.title}
        </Link>
      </h3>
      {post.excerpt ? (
        <p className="mt-3 line-clamp-3 leading-relaxed text-zinc-600">{post.excerpt}</p>
      ) : null}
      {post.author ? <p className="mt-auto pt-4 text-sm text-zinc-500">By {post.author}</p> : null}
    </article>
  );
}
