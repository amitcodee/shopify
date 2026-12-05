import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  applyThemeTemplate,
  findThemeTemplate,
  MAX_STORE_THEMES,
  newBlock,
  parseTheme,
  type StoreTheme,
  type StoreThemeCreate,
  storeThemeCreateSchema,
  storeThemeRenameSchema,
  type Theme,
  type ThemeLibrary,
  themeSettingsSchema,
} from '@repo/contracts';
import { Prisma } from '@repo/db';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { TenantDb } from '../database/database.module.js';
import { planHasFeature } from '../platform/plans.service.js';
import { TemplatePurchasesService } from '../platform/template-purchases.js';
import { StoreResolver } from '../storefront/store-resolver.js';
import {
  RequireFeature,
  RequirePermission,
  StoreAccessGuard,
} from '../tenancy/store-access.guard.js';

type Row = {
  id: string;
  name: string;
  preset: string;
  settings: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
};

/** The design a new theme starts from when the merchant picks "Blank". */
export function blankTheme(storeName: string, live: Theme): Theme {
  const s = live.settings;
  return {
    preset: 'minimal',
    settings: themeSettingsSchema.parse({
      // Site identity belongs to the store, not the design.
      logoUrl: s.logoUrl,
      logoWidth: s.logoWidth,
      logoWidthMobile: s.logoWidthMobile,
      faviconUrl: s.faviconUrl,
      heroTitle: storeName,
      showTrustBar: false,
      showCollections: false,
      showFeatured: false,
      showCollectionCarousels: false,
      showBrandStory: false,
      showBlogPosts: false,
      showNewsletter: false,
      blocks: [
        { ...newBlock('heading', 'b-0000wlcm'), text: `Welcome to ${storeName}`.slice(0, 120) },
        newBlock('text', 'b-0000text'),
      ],
      sectionOrder: ['b-0000wlcm', 'b-0000text'],
    }),
  };
}

/**
 * The theme library: the merchant's own saved designs (Pro). One opens in the theme editor at a
 * time through the store's draft; while it is open, every autosave also lands in the saved theme.
 */
@Injectable()
export class StoreThemesService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly resolver: StoreResolver,
    private readonly templates: TemplatePurchasesService,
  ) {}

  async list(storeId: string): Promise<ThemeLibrary> {
    return this.tenantDb.run(storeId, async (tx) => {
      const [store, rows, allowed] = await Promise.all([
        tx.store.findUniqueOrThrow({
          where: { id: storeId },
          select: { liveThemeId: true, themeDraft: true },
        }),
        tx.storeTheme.findMany({ where: { storeId }, orderBy: { updatedAt: 'desc' } }),
        planHasFeature(tx, storeId, 'custom_themes'),
      ]);
      const editingId = draftThemeId(store.themeDraft);
      return {
        allowed,
        themes: rows.map((row) => toStoreTheme(row, store.liveThemeId, editingId)),
      };
    });
  }

  async create(
    store: StoreContext,
    input: z.output<typeof storeThemeCreateSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<StoreTheme> {
    return this.tenantDb.run(store.id, async (tx) => {
      const current = await tx.store.findUniqueOrThrow({
        where: { id: store.id },
        select: { name: true, themePreset: true, themeSettings: true },
      });
      const live = parseTheme(current.themePreset, current.themeSettings);
      let design: Theme;
      if (input.source === 'live') design = live;
      else if (input.source === 'template') {
        const template = findThemeTemplate(input.templateId ?? '');
        if (!template) throw new UnprocessableEntityException('Pick a template to start from.');
        design = applyThemeTemplate(template, live.settings);
      } else design = blankTheme(current.name, live);

      await this.assertRoom(tx, store.id);
      const row = await tx.storeTheme.create({
        data: {
          storeId: store.id,
          name: input.name,
          preset: design.preset,
          settings: design.settings,
        },
      });
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'theme.created',
        entityType: 'storeTheme',
        entityId: row.id,
        data: { name: input.name, source: input.source, template: input.templateId ?? null },
        meta,
      });
      return toStoreTheme(row, null, null);
    });
  }

  async rename(storeId: string, themeId: string, name: string): Promise<StoreTheme> {
    return this.tenantDb.run(storeId, async (tx) => {
      await this.find(tx, storeId, themeId);
      const row = await tx.storeTheme.update({ where: { id: themeId }, data: { name } });
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { liveThemeId: true, themeDraft: true },
      });
      return toStoreTheme(row, store.liveThemeId, draftThemeId(store.themeDraft));
    });
  }

  async duplicate(storeId: string, themeId: string): Promise<StoreTheme> {
    return this.tenantDb.run(storeId, async (tx) => {
      const source = await this.find(tx, storeId, themeId);
      await this.assertRoom(tx, storeId);
      const row = await tx.storeTheme.create({
        data: {
          storeId,
          name: `Copy of ${source.name}`.slice(0, 60),
          preset: source.preset,
          settings: source.settings ?? {},
        },
      });
      return toStoreTheme(row, null, null);
    });
  }

  async remove(storeId: string, themeId: string, actor: AuthUser, meta: RequestMeta) {
    await this.tenantDb.run(storeId, async (tx) => {
      const theme = await this.find(tx, storeId, themeId);
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { liveThemeId: true, themeDraft: true },
      });
      // The storefront keeps its design: only the saved copy goes.
      await tx.storeTheme.delete({ where: { id: themeId } });
      await tx.store.update({
        where: { id: storeId },
        data: {
          ...(store.liveThemeId === themeId ? { liveThemeId: null } : {}),
          // An open editor session on this theme becomes an edit of nothing: close it.
          ...(draftThemeId(store.themeDraft) === themeId
            ? { themeDraft: Prisma.DbNull, themeDraftUpdatedAt: null }
            : {}),
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'theme.deleted',
        entityType: 'storeTheme',
        entityId: themeId,
        data: { name: theme.name },
        meta,
      });
    });
  }

  /**
   * Opens a saved theme in the editor: it becomes the store's draft. Unpublished edits of the
   * live design are not thrown away: they are kept in the library as their own theme first.
   */
  async edit(storeId: string, themeId: string): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const row = await this.find(tx, storeId, themeId);
      const theme = parseTheme(row.preset, row.settings);
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { themeDraft: true, themeDraftUpdatedAt: true },
      });
      if (store.themeDraft && !draftThemeId(store.themeDraft)) {
        const raw = store.themeDraft as { preset?: string; settings?: unknown };
        const kept = parseTheme(raw.preset ?? '', raw.settings);
        const when = (store.themeDraftUpdatedAt ?? new Date()).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          timeZone: 'Asia/Kolkata',
        });
        await tx.storeTheme.create({
          data: {
            storeId,
            name: `Unpublished edits (${when})`,
            preset: kept.preset,
            settings: kept.settings,
          },
        });
      }
      await tx.store.update({
        where: { id: storeId },
        data: { themeDraft: { ...theme, themeId }, themeDraftUpdatedAt: new Date() },
      });
    });
  }

  /** Makes a saved theme the live design. */
  async publish(storeId: string, themeId: string, actor: AuthUser, meta: RequestMeta) {
    const row = await this.tenantDb.run(storeId, (tx) => this.find(tx, storeId, themeId));
    const theme = parseTheme(row.preset, row.settings);
    await this.templates.assertCanApply(storeId, theme.settings.template);
    await this.tenantDb.run(storeId, async (tx) => {
      await tx.store.update({
        where: { id: storeId },
        data: {
          themePreset: theme.preset,
          themeSettings: theme.settings,
          liveThemeId: themeId,
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'theme.published',
        entityType: 'storeTheme',
        entityId: themeId,
        data: { name: row.name, preset: theme.preset },
        meta,
      });
    });
    this.resolver.invalidate();
  }

  private async find(tx: Prisma.TransactionClient, storeId: string, themeId: string) {
    const row = await tx.storeTheme.findFirst({ where: { id: themeId, storeId } });
    if (!row) throw new NotFoundException('Theme not found.');
    return row;
  }

  private async assertRoom(tx: Prisma.TransactionClient, storeId: string) {
    if ((await tx.storeTheme.count({ where: { storeId } })) >= MAX_STORE_THEMES) {
      throw new ConflictException(
        `You can keep up to ${MAX_STORE_THEMES} themes. Delete one you no longer use.`,
      );
    }
  }
}

/** The saved theme a stored draft belongs to, if any. */
export function draftThemeId(draft: Prisma.JsonValue | null): string | null {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return null;
  const id = (draft as Record<string, unknown>).themeId;
  return typeof id === 'string' ? id : null;
}

function toStoreTheme(row: Row, liveId: string | null, editingId: string | null): StoreTheme {
  const theme = parseTheme(row.preset, row.settings);
  return {
    id: row.id,
    name: row.name,
    ...theme,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    live: row.id === liveId,
    editing: row.id === editingId,
  };
}

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/themes')
export class StoreThemesController {
  constructor(private readonly themes: StoreThemesService) {}

  @Get()
  @RequirePermission('settings:read')
  list(@CurrentStore() store: StoreContext): Promise<ThemeLibrary> {
    return this.themes.list(store.id);
  }

  @Post()
  @RequirePermission('themes:write')
  @RequireFeature('custom_themes')
  @ApiZodBody(storeThemeCreateSchema)
  create(
    @CurrentStore() store: StoreContext,
    @Body(new ZodPipe(storeThemeCreateSchema)) body: StoreThemeCreate & { name: string },
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<StoreTheme> {
    return this.themes.create(store, body as z.output<typeof storeThemeCreateSchema>, user, meta);
  }

  @Patch(':themeId')
  @RequirePermission('themes:write')
  @RequireFeature('custom_themes')
  @ApiZodBody(storeThemeRenameSchema)
  rename(
    @CurrentStore() store: StoreContext,
    @Param('themeId', UuidParam) themeId: string,
    @Body(new ZodPipe(storeThemeRenameSchema)) body: { name: string },
  ): Promise<StoreTheme> {
    return this.themes.rename(store.id, themeId, body.name);
  }

  @Post(':themeId/duplicate')
  @RequirePermission('themes:write')
  @RequireFeature('custom_themes')
  duplicate(
    @CurrentStore() store: StoreContext,
    @Param('themeId', UuidParam) themeId: string,
  ): Promise<StoreTheme> {
    return this.themes.duplicate(store.id, themeId);
  }

  @Post(':themeId/edit')
  @RequirePermission('themes:write')
  @RequireFeature('custom_themes')
  @HttpCode(204)
  edit(
    @CurrentStore() store: StoreContext,
    @Param('themeId', UuidParam) themeId: string,
  ): Promise<void> {
    return this.themes.edit(store.id, themeId);
  }

  @Post(':themeId/publish')
  @RequirePermission('themes:write')
  @RequireFeature('custom_themes')
  @HttpCode(204)
  publish(
    @CurrentStore() store: StoreContext,
    @Param('themeId', UuidParam) themeId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.themes.publish(store.id, themeId, user, meta);
  }

  /** Deleting stays possible on any plan, so a downgraded store can tidy up. */
  @Delete(':themeId')
  @RequirePermission('themes:write')
  @HttpCode(204)
  remove(
    @CurrentStore() store: StoreContext,
    @Param('themeId', UuidParam) themeId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.themes.remove(store.id, themeId, user, meta);
  }
}
