import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Inject,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  type BlogPost,
  blogPostInputSchema,
  type Menu,
  type MenuHandle,
  menuHandleSchema,
  menuInputSchema,
  type Page,
  pageInputSchema,
  type Policy,
  policyInputSchema,
  type PolicyKind,
  policyKindSchema,
} from '@repo/contracts';
import type { z } from 'zod';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { ImageProcessor, MAX_IMAGE_BYTES } from '../storage/image-processor.js';
import { MediaUrls } from '../storage/storage.module.js';
import { OBJECT_STORAGE, type ObjectStorage } from '../storage/storage.js';
import { BlogService } from './blog.service.js';
import { OnlineStoreService } from './online-store.service.js';

type PageBody = z.output<typeof pageInputSchema>;

/** Online store content: pages, policies and navigation menus. */
@ApiTags('Online store')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId')
export class OnlineStoreController {
  constructor(
    private readonly onlineStore: OnlineStoreService,
    private readonly blog: BlogService,
    private readonly images: ImageProcessor,
    private readonly media: MediaUrls,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  @Get('pages')
  @RequirePermission('settings:read')
  listPages(@CurrentStore() store: StoreContext): Promise<Page[]> {
    return this.onlineStore.listPages(store.id);
  }

  @Post('pages')
  @RequirePermission('themes:write')
  @ApiZodBody(pageInputSchema)
  createPage(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(pageInputSchema)) body: PageBody,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Page> {
    return this.onlineStore.createPage(store.id, body, user, meta);
  }

  @Get('pages/:pageId')
  @RequirePermission('settings:read')
  getPage(
    @CurrentStore() store: StoreContext,
    @Param('pageId', UuidParam) id: string,
  ): Promise<Page> {
    return this.onlineStore.getPage(store.id, id);
  }

  @Put('pages/:pageId')
  @RequirePermission('themes:write')
  @ApiZodBody(pageInputSchema)
  updatePage(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('pageId', UuidParam) id: string,
    @Body(new ZodPipe(pageInputSchema)) body: PageBody,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Page> {
    return this.onlineStore.updatePage(store.id, id, body, user, meta);
  }

  @Delete('pages/:pageId')
  @HttpCode(204)
  @RequirePermission('themes:write')
  removePage(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('pageId', UuidParam) id: string,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.onlineStore.removePage(store.id, id, user, meta);
  }

  @Get('blog-posts')
  @RequirePermission('settings:read')
  listPosts(@CurrentStore() store: StoreContext): Promise<BlogPost[]> {
    return this.blog.list(store.id);
  }

  @Post('blog-posts')
  @RequirePermission('themes:write')
  @ApiZodBody(blogPostInputSchema)
  createPost(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(blogPostInputSchema)) body: z.output<typeof blogPostInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<BlogPost> {
    return this.blog.create(store.id, body, user, meta);
  }

  /** Uploads a cover or in-article image for a blog post and returns its link. */
  @Post('blog-posts/assets')
  @RequirePermission('themes:write')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  async uploadPostImage(
    @CurrentStore() store: StoreContext,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<{ url: string; width: number; height: number }> {
    if (!file) throw new BadRequestException('Attach the image in the "file" field.');
    const image = await this.images.process(file.buffer, []);
    const key = `stores/${store.id}/blog/${randomUUID()}.webp`;
    await this.storage.put(key, image.data, 'image/webp');
    return { url: this.media.url(key), width: image.width, height: image.height };
  }

  @Get('blog-posts/:postId')
  @RequirePermission('settings:read')
  getPost(
    @CurrentStore() store: StoreContext,
    @Param('postId', UuidParam) id: string,
  ): Promise<BlogPost> {
    return this.blog.get(store.id, id);
  }

  @Put('blog-posts/:postId')
  @RequirePermission('themes:write')
  @ApiZodBody(blogPostInputSchema)
  updatePost(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('postId', UuidParam) id: string,
    @Body(new ZodPipe(blogPostInputSchema)) body: z.output<typeof blogPostInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<BlogPost> {
    return this.blog.update(store.id, id, body, user, meta);
  }

  @Delete('blog-posts/:postId')
  @HttpCode(204)
  @RequirePermission('themes:write')
  removePost(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('postId', UuidParam) id: string,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.blog.remove(store.id, id, user, meta);
  }

  @Get('policies')
  @RequirePermission('settings:read')
  listPolicies(@CurrentStore() store: StoreContext): Promise<Policy[]> {
    return this.onlineStore.listPolicies(store.id);
  }

  @Put('policies/:kind')
  @RequirePermission('themes:write')
  @ApiZodBody(policyInputSchema)
  setPolicy(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('kind', new ZodPipe(policyKindSchema)) kind: PolicyKind,
    @Body(new ZodPipe(policyInputSchema)) body: z.output<typeof policyInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Policy> {
    return this.onlineStore.setPolicy(store.id, kind, body.body, user, meta);
  }

  @Get('menus')
  @RequirePermission('settings:read')
  listMenus(@CurrentStore() store: StoreContext): Promise<Menu[]> {
    return this.onlineStore.listMenus(store.id);
  }

  @Put('menus/:handle')
  @RequirePermission('themes:write')
  @ApiZodBody(menuInputSchema)
  setMenu(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('handle', new ZodPipe(menuHandleSchema)) handle: MenuHandle,
    @Body(new ZodPipe(menuInputSchema)) body: z.output<typeof menuInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Menu> {
    return this.onlineStore.setMenu(store.id, handle, body.items, user, meta);
  }

  /** Back to the default menu (catalog + collections for main, search for footer). */
  @Delete('menus/:handle')
  @HttpCode(204)
  @RequirePermission('themes:write')
  resetMenu(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('handle', new ZodPipe(menuHandleSchema)) handle: MenuHandle,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.onlineStore.resetMenu(store.id, handle, user, meta);
  }
}
