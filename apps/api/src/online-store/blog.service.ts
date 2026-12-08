import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type BlogBlock,
  blogBlocksSchema,
  blogBlocksToText,
  type BlogPostCard,
  type BlogPost as BlogPostDto,
  type blogPostInputSchema,
  type Paginated,
  readingMinutes,
  type StorefrontBlogPost,
  wordCount,
} from '@repo/contracts';
import type { BlogPost, Prisma, TenantTx } from '@repo/db';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { uniqueHandle } from '../catalog/handles.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { TenantDb } from '../database/database.module.js';

type PostInput = z.output<typeof blogPostInputSchema>;

const PAGE_SIZE = 12;

/** Stored blocks, re-validated on the way out (rows written before a schema change stay safe). */
function blocksOf(p: BlogPost): BlogBlock[] {
  const parsed = blogBlocksSchema.safeParse(p.blocks);
  return parsed.success ? parsed.data : [];
}

function toDto(p: BlogPost): BlogPostDto {
  return {
    id: p.id,
    title: p.title,
    handle: p.handle,
    excerpt: p.excerpt,
    body: p.body,
    author: p.author,
    tags: p.tags,
    publishedAt: p.publishedAt?.toISOString() ?? null,
    status: !p.publishedAt ? 'draft' : p.publishedAt > new Date() ? 'scheduled' : 'published',
    updatedAt: p.updatedAt.toISOString(),
    blocks: blocksOf(p),
    coverImageUrl: p.coverImageUrl,
    coverImageAlt: p.coverImageAlt,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    focusKeyword: p.focusKeyword,
    noindex: p.noindex,
  };
}

type PublishedPost = BlogPost & { publishedAt: Date };

function toCard(p: PublishedPost): BlogPostCard {
  return {
    title: p.title,
    handle: p.handle,
    excerpt: p.excerpt,
    coverImageUrl: p.coverImageUrl,
    coverImageAlt: p.coverImageAlt,
    author: p.author,
    tags: p.tags,
    publishedAt: p.publishedAt.toISOString(),
    readingMinutes: readingMinutes(wordCount(p.body)),
  };
}

function toStorefront(p: PublishedPost, related: BlogPostCard[]): StorefrontBlogPost {
  const words = wordCount(p.body);
  return {
    title: p.title,
    handle: p.handle,
    excerpt: p.excerpt,
    body: p.body,
    author: p.author,
    tags: p.tags,
    publishedAt: p.publishedAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    blocks: blocksOf(p),
    coverImageUrl: p.coverImageUrl,
    coverImageAlt: p.coverImageAlt,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    noindex: p.noindex,
    wordCount: words,
    readingMinutes: readingMinutes(words),
    related,
  };
}

/** Published means a publish time that has arrived (scheduled posts appear on their own). */
const published = (storeId: string): Prisma.BlogPostWhereInput => ({
  storeId,
  publishedAt: { not: null, lte: new Date() },
});

@Injectable()
export class BlogService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
  ) {}

  list(storeId: string): Promise<BlogPostDto[]> {
    return this.tenantDb.run(storeId, async (tx) =>
      (
        await tx.blogPost.findMany({
          where: { storeId },
          orderBy: [{ publishedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
        })
      ).map(toDto),
    );
  }

  get(storeId: string, id: string): Promise<BlogPostDto> {
    return this.tenantDb.run(storeId, async (tx) => toDto(await this.find(tx, storeId, id)));
  }

  create(storeId: string, input: PostInput, actor: AuthUser, meta: RequestMeta) {
    return this.tenantDb.run(storeId, async (tx) => {
      const handle = await uniqueHandle(input.handle, input.title, async (h) =>
        Boolean(await tx.blogPost.findFirst({ where: { storeId, handle: h } })),
      );
      const created = await tx.blogPost.create({
        data: { storeId, ...this.fields(input), handle },
      });
      await this.record(tx, storeId, actor, 'blog_post.created', created, meta);
      return toDto(created);
    });
  }

  update(storeId: string, id: string, input: PostInput, actor: AuthUser, meta: RequestMeta) {
    return this.tenantDb.run(storeId, async (tx) => {
      const existing = await this.find(tx, storeId, id);
      const handle =
        input.handle && input.handle !== existing.handle
          ? await uniqueHandle(input.handle, input.title, async (h) =>
              Boolean(await tx.blogPost.findFirst({ where: { storeId, handle: h } })),
            )
          : existing.handle;
      const updated = await tx.blogPost.update({
        where: { id },
        data: { ...this.fields(input), handle },
      });
      await this.record(tx, storeId, actor, 'blog_post.updated', updated, meta);
      return toDto(updated);
    });
  }

  remove(storeId: string, id: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    return this.tenantDb.run(storeId, async (tx) => {
      const post = await this.find(tx, storeId, id);
      await tx.blogPost.delete({ where: { id } });
      await this.record(tx, storeId, actor, 'blog_post.deleted', post, meta);
    });
  }

  storefrontList(
    storeId: string,
    query: { tag?: string; page: number },
  ): Promise<Paginated<BlogPostCard>> {
    return this.tenantDb.run(storeId, async (tx) => {
      const where: Prisma.BlogPostWhereInput = {
        ...published(storeId),
        ...(query.tag ? { tags: { has: query.tag } } : {}),
      };
      const [rows, total] = await Promise.all([
        tx.blogPost.findMany({
          where,
          orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        tx.blogPost.count({ where }),
      ]);
      return {
        items: rows.map((r) => toCard(r as PublishedPost)),
        page: query.page,
        pageSize: PAGE_SIZE,
        total,
      };
    });
  }

  storefrontPost(storeId: string, handle: string): Promise<StorefrontBlogPost> {
    return this.tenantDb.run(storeId, async (tx) => {
      const post = await tx.blogPost.findFirst({ where: { ...published(storeId), handle } });
      if (!post) throw new NotFoundException('Post not found.');
      // Keep reading: posts sharing a tag first, then the newest others.
      const others = await tx.blogPost.findMany({
        where: { ...published(storeId), id: { not: post.id } },
        orderBy: { publishedAt: 'desc' },
        take: 30,
      });
      const shared = (o: BlogPost) => o.tags.filter((t) => post.tags.includes(t)).length;
      const related = others
        .map((o, i) => ({ o, i, score: shared(o) }))
        .sort((a, b) => b.score - a.score || a.i - b.i)
        .slice(0, 3)
        .map(({ o }) => toCard(o as PublishedPost));
      return toStorefront(post as PublishedPost, related);
    });
  }

  private fields(input: PostInput) {
    const blocks = input.blocks;
    return {
      title: input.title,
      excerpt: input.excerpt,
      // Blocks are the article; `body` keeps its plain text for search, feeds and old readers.
      body: blocks.length ? blogBlocksToText(blocks) : input.body,
      blocks: blocks as unknown as Prisma.InputJsonValue,
      coverImageUrl: input.coverImageUrl,
      coverImageAlt: input.coverImageAlt,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      focusKeyword: input.focusKeyword,
      noindex: input.noindex,
      author: input.author,
      tags: input.tags,
      publishedAt: input.publishedAt ? new Date(input.publishedAt) : null,
    };
  }

  private async find(tx: TenantTx, storeId: string, id: string): Promise<BlogPost> {
    const post = await tx.blogPost.findFirst({ where: { id, storeId } });
    if (!post) throw new NotFoundException('Post not found.');
    return post;
  }

  private record(
    tx: TenantTx,
    storeId: string,
    actor: AuthUser,
    action: string,
    post: BlogPost,
    meta: RequestMeta,
  ) {
    return this.audit.record(tx, {
      storeId,
      actorUserId: actor.id,
      action,
      entityType: 'blog_post',
      entityId: post.id,
      data: { title: post.title },
      meta,
    });
  }
}
