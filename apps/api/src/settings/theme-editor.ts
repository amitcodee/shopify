import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Post,
  Put,
  ServiceUnavailableException,
  UnprocessableEntityException,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { InjectThrottlerStorage, Throttle, type ThrottlerStorage } from '@nestjs/throttler';
import {
  findThemeTemplate,
  parseStoreApps,
  parseTheme,
  type StoreApps,
  storeAppsSchema,
  type Theme,
  type ThemeAiResult,
  themeAiInputSchema,
  type ThemeDraft,
  themeInputSchema,
  type ThemePreviewToken,
  themeSettingsSchema,
  THEME_TEMPLATES,
} from '@repo/contracts';
import { Prisma } from '@repo/db';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { signToken } from '../common/crypto.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { ENV, type Env } from '../config/env.js';
import { TenantDb } from '../database/database.module.js';
import { StoreResolver } from '../storefront/store-resolver.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { TemplatePurchasesService } from '../platform/template-purchases.js';
import { ImageProcessor, MAX_IMAGE_BYTES } from '../storage/image-processor.js';
import { MediaUrls } from '../storage/storage.module.js';
import { OBJECT_STORAGE, type ObjectStorage } from '../storage/storage.js';
import { draftThemeId } from './store-themes.js';
import { THEME_AI_CLIENT, type ThemeAiClient } from './theme-ai.js';
import { designWithAi } from '../ai/ai-design.js';
import type { AiImage } from '../ai/ai-client.js';
import { AI_UPLOAD } from '../ai/ai.controller.js';
import { aiPayload, AiService, callAi, promptImages } from '../ai/ai.service.js';
import { PAGE_READER, type PageReader } from '../ai/web-page.js';

export const PREVIEW_PURPOSE = 'theme-preview';
const PREVIEW_TTL_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The theme editor's backend: an unpublished draft per store, signed tokens that let the
 * editor's preview frame render that draft, publishing, store apps and the AI assistant.
 */
@Injectable()
export class ThemeEditorService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly resolver: StoreResolver,
    @Inject(ENV) private readonly env: Env,
    @Inject(THEME_AI_CLIENT) private readonly ai: ThemeAiClient | null,
    private readonly storeAi: AiService,
    private readonly templates: TemplatePurchasesService,
    @Inject(PAGE_READER) private readonly pages: PageReader,
    @InjectThrottlerStorage() private readonly throttle: ThrottlerStorage,
  ) {}

  async getDraft(storeId: string): Promise<ThemeDraft | null> {
    const store = await this.tenantDb.run(storeId, (tx) =>
      tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { themeDraft: true, themeDraftUpdatedAt: true },
      }),
    );
    if (!store.themeDraft || !store.themeDraftUpdatedAt) return null;
    const raw = store.themeDraft as { preset?: string; settings?: unknown };
    return {
      ...parseTheme(raw.preset ?? '', raw.settings),
      updatedAt: store.themeDraftUpdatedAt.toISOString(),
      theme: await this.draftTheme(storeId, draftThemeId(store.themeDraft)),
    };
  }

  /**
   * Saves the draft. When the draft is a saved theme opened from the theme library, the saved
   * theme gets the same design, so the library always holds the latest edits.
   */
  async saveDraft(storeId: string, theme: Theme): Promise<ThemeDraft> {
    const updatedAt = new Date();
    const saved = await this.tenantDb.run(storeId, async (tx) => {
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { themeDraft: true },
      });
      const themeId = draftThemeId(store.themeDraft);
      const owner = themeId
        ? await tx.storeTheme.findFirst({
            where: { id: themeId, storeId },
            select: { id: true, name: true },
          })
        : null;
      await tx.store.update({
        where: { id: storeId },
        data: {
          themeDraft: owner ? { ...theme, themeId: owner.id } : theme,
          themeDraftUpdatedAt: updatedAt,
        },
      });
      if (owner) {
        await tx.storeTheme.update({
          where: { id: owner.id },
          data: { preset: theme.preset, settings: theme.settings },
        });
      }
      return owner;
    });
    return { ...theme, updatedAt: updatedAt.toISOString(), theme: saved };
  }

  private async draftTheme(storeId: string, themeId: string | null) {
    if (!themeId) return null;
    return this.tenantDb.run(storeId, (tx) =>
      tx.storeTheme.findFirst({
        where: { id: themeId, storeId },
        select: { id: true, name: true },
      }),
    );
  }

  async discardDraft(storeId: string): Promise<void> {
    await this.tenantDb.run(storeId, (tx) =>
      tx.store.update({
        where: { id: storeId },
        data: { themeDraft: Prisma.DbNull, themeDraftUpdatedAt: null },
      }),
    );
  }

  /** Makes the draft the live theme and clears it. */
  async publishDraft(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<Theme> {
    const draft = await this.getDraft(storeId);
    if (!draft) throw new NotFoundException('There is no draft to publish.');
    const theme: Theme = { preset: draft.preset, settings: draft.settings };
    await this.tenantDb.run(storeId, async (tx) => {
      await tx.store.update({
        where: { id: storeId },
        data: {
          themePreset: theme.preset,
          themeSettings: theme.settings,
          // A saved theme published from the editor shows as live in the theme library.
          liveThemeId: draft.theme?.id ?? null,
          themeDraft: Prisma.DbNull,
          themeDraftUpdatedAt: null,
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'theme.published',
        entityType: 'theme',
        entityId: storeId,
        data: { preset: theme.preset, template: theme.settings.template },
        meta,
      });
    });
    this.resolver.invalidate();
    return theme;
  }

  previewToken(storeId: string): ThemePreviewToken {
    const token = signToken(
      this.env.APP_ENCRYPTION_KEY,
      PREVIEW_PURPOSE,
      { s: storeId },
      PREVIEW_TTL_MS,
    );
    return { token, expiresAt: new Date(Date.now() + PREVIEW_TTL_MS).toISOString() };
  }

  // Apps
  async getApps(storeId: string): Promise<StoreApps> {
    const store = await this.tenantDb.run(storeId, (tx) =>
      tx.store.findUniqueOrThrow({ where: { id: storeId }, select: { apps: true } }),
    );
    return parseStoreApps(store.apps);
  }

  async saveApps(
    storeId: string,
    apps: StoreApps,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<StoreApps> {
    await this.tenantDb.run(storeId, async (tx) => {
      if (apps.aiDesign.enabled || apps.aiInsights.enabled) {
        const connection = await tx.storeAiConnection.findUnique({
          where: { storeId },
          select: { id: true },
        });
        if (!connection) {
          throw new BadRequestException(
            'Connect your AI model first (choose a provider, paste its API key and pick a model).',
          );
        }
      }
      await tx.store.update({
        where: { id: storeId },
        data: { apps: apps },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'apps.updated',
        entityType: 'apps',
        entityId: storeId,
        data: Object.fromEntries(
          Object.entries(apps).map(([id, app]) => [id, 'enabled' in app ? app.enabled : true]),
        ),
        meta,
      });
    });
    this.resolver.invalidate();
    return apps;
  }

  // AI design assistant
  /**
   * Which model "Ask AI" uses: the store's own (AI design app on with a connected model),
   * otherwise the platform's, if the platform has one.
   */
  async aiStatus(storeId: string): Promise<{ enabled: boolean; ownModel: boolean }> {
    const status = await this.storeAi.status(storeId);
    return { enabled: status.design || this.ai !== null, ownModel: status.design };
  }

  /** Template ids the store may apply: free ones and every owned (or included) style. */
  private async usableTemplates(storeId: string, current: string) {
    const owned = new Set(
      (await this.templates.list(storeId)).filter((t) => t.owned).map((t) => t.styleId as string),
    );
    const industry = findThemeTemplate(current)?.industry;
    return THEME_TEMPLATES.filter((t) => t.premium === null || owned.has(t.style)).sort(
      (a, b) => Number(b.industry === industry) - Number(a.industry === industry),
    );
  }

  async askAi(
    storeId: string,
    input: { prompt: string; theme: Theme; url: string },
    images: AiImage[] = [],
  ): Promise<ThemeAiResult> {
    const status = await this.storeAi.status(storeId);
    const { name } = await this.tenantDb.run(storeId, (tx) =>
      tx.store.findUniqueOrThrow({ where: { id: storeId }, select: { name: true } }),
    );
    if (status.design) {
      const client = await this.storeAi.clientFor(storeId, 'aiDesign');
      const page = input.url ? await callAi(() => this.pages.read(input.url)) : null;
      const templates = await this.usableTemplates(storeId, input.theme.settings.template);
      return callAi(() =>
        designWithAi(client, {
          storeName: name,
          theme: input.theme,
          prompt: input.prompt,
          images,
          page,
          templates,
        }),
      );
    }
    if (!this.ai) {
      throw new ServiceUnavailableException(
        'Turn on the AI design app in Apps and connect your AI model to use Ask AI.',
      );
    }
    if (images.length || input.url) {
      throw new BadRequestException(
        'Reference images and links need the AI design app with your own AI model (Apps → AI design).',
      );
    }
    // The platform pays for these calls: cap them per store per day (AI-01). A store's own
    // model (AI design app) is billed to the store and not capped here.
    const day = await this.throttle.increment(
      storeId,
      DAY_MS,
      this.env.THEME_AI_DAILY_LIMIT,
      DAY_MS,
      'theme-ai-daily',
    );
    if (day.isBlocked) {
      throw new HttpException(
        {
          detail: `Ask AI is limited to ${this.env.THEME_AI_DAILY_LIMIT} requests a day per store. Try again tomorrow, or connect your own AI model in Apps → AI design.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const output = await this.ai.suggest(input.prompt, input.theme, name);
    if (!output) {
      throw new UnprocessableEntityException(
        'The assistant could not help with that request. Try describing the look you want.',
      );
    }
    const theme = input.theme;
    // Apply each suggested value only if it passes the same validation as a manual edit.
    let settings = theme.settings;
    const changed: string[] = [];
    for (const [key, value] of Object.entries(output.changes)) {
      if (value === null || value === undefined) continue;
      const candidate = themeSettingsSchema.safeParse({ ...settings, [key]: value });
      if (!candidate.success) continue;
      if (
        JSON.stringify(candidate.data[key as keyof typeof settings]) ===
        JSON.stringify(settings[key as keyof typeof settings])
      )
        continue;
      settings = candidate.data;
      changed.push(key);
    }
    const preset = output.preset ?? theme.preset;
    if (preset !== theme.preset) changed.unshift('preset');
    return { summary: output.summary, theme: { preset, settings }, changed };
  }
}

type AiBody = z.output<typeof themeAiInputSchema>;

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId')
export class ThemeEditorController {
  constructor(
    private readonly editor: ThemeEditorService,
    private readonly templates: TemplatePurchasesService,
    private readonly images: ImageProcessor,
    private readonly media: MediaUrls,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  /**
   * Uploads a site-identity image (logo or favicon) and returns its link. The link is saved into
   * the theme draft by the editor, so it goes live only when the merchant publishes.
   */
  @Post('theme/assets')
  @RequirePermission('themes:write')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  async uploadAsset(
    @CurrentStore() store: StoreContext,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<{ url: string; width: number; height: number }> {
    if (!file) throw new BadRequestException('Attach the image in the "file" field.');
    // One copy only: the header and browser tab show it small.
    const image = await this.images.process(file.buffer, []);
    const key = `stores/${store.id}/branding/${randomUUID()}.webp`;
    await this.storage.put(key, image.data, 'image/webp');
    return { url: this.media.url(key), width: image.width, height: image.height };
  }

  @Get('theme/draft')
  @RequirePermission('settings:read')
  async draft(@CurrentStore() store: StoreContext): Promise<{ draft: ThemeDraft | null }> {
    return { draft: await this.editor.getDraft(store.id) };
  }

  @Put('theme/draft')
  @RequirePermission('themes:write')
  @ApiZodBody(themeInputSchema)
  saveDraft(
    @CurrentStore() store: StoreContext,
    @Body(new ZodPipe(themeInputSchema)) body: Theme,
  ): Promise<ThemeDraft> {
    return this.editor.saveDraft(store.id, body);
  }

  @Delete('theme/draft')
  @RequirePermission('themes:write')
  @HttpCode(204)
  discardDraft(@CurrentStore() store: StoreContext): Promise<void> {
    return this.editor.discardDraft(store.id);
  }

  @Post('theme/draft/publish')
  @RequirePermission('themes:write')
  @HttpCode(200)
  async publish(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Theme> {
    const draft = await this.editor.getDraft(store.id);
    if (draft) await this.templates.assertCanUse(store.id, draft.settings);
    return this.editor.publishDraft(store.id, user, meta);
  }

  @Post('theme/preview-token')
  @RequirePermission('themes:write')
  @HttpCode(200)
  previewToken(@CurrentStore() store: StoreContext): ThemePreviewToken {
    return this.editor.previewToken(store.id);
  }

  /** Whether "Ask AI" is available, and whether it runs on the store's own model. */
  @Get('theme/ai')
  @RequirePermission('settings:read')
  aiStatus(@CurrentStore() store: StoreContext): Promise<{ enabled: boolean; ownModel: boolean }> {
    return this.editor.aiStatus(store.id);
  }

  /** JSON, or multipart with a `payload` JSON field and up to 3 reference `images`. */
  @Post('theme/ai')
  @RequirePermission('themes:write')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiZodBody(themeAiInputSchema)
  @UseInterceptors(AI_UPLOAD)
  async askAi(
    @CurrentStore() store: StoreContext,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ): Promise<ThemeAiResult> {
    const input: AiBody = aiPayload(themeAiInputSchema, body);
    return this.editor.askAi(store.id, input, await promptImages(files));
  }

  @Get('apps')
  @RequirePermission('settings:read')
  apps(@CurrentStore() store: StoreContext): Promise<StoreApps> {
    return this.editor.getApps(store.id);
  }

  @Put('apps')
  @RequirePermission('themes:write')
  @ApiZodBody(storeAppsSchema)
  saveApps(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(storeAppsSchema)) body: StoreApps,
    @ReqMeta() meta: RequestMeta,
  ): Promise<StoreApps> {
    return this.editor.saveApps(store.id, body, user, meta);
  }
}
