import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  type AiConnection,
  aiConnectionInputSchema,
  type AiInsightsReply,
  aiInsightsInputSchema,
  type AiModels,
  aiModelsInputSchema,
  type AiProductSuggestion,
  aiProductInputSchema,
  type AiStatus,
  AI_MAX_IMAGE_BYTES,
  AI_MAX_IMAGES,
} from '@repo/contracts';
import type { z } from 'zod';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { AiInsightsService } from './ai-insights.service.js';
import { AiProductService } from './ai-product.service.js';
import { aiPayload, AiService, promptImages } from './ai.service.js';

/** Multipart limits for prompts with reference images. */
export const AI_UPLOAD = FilesInterceptor('images', AI_MAX_IMAGES, {
  limits: {
    fileSize: AI_MAX_IMAGE_BYTES,
    files: AI_MAX_IMAGES,
    fields: 2,
    fieldSize: 2 * 1024 * 1024,
  },
});

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/ai')
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly products: AiProductService,
    private readonly insights: AiInsightsService,
  ) {}

  /** The connected model (never the key) and which AI apps are ready. */
  @Get()
  @RequirePermission('products:read')
  status(@CurrentStore() store: StoreContext): Promise<AiStatus> {
    return this.ai.status(store.id);
  }

  @Post('models')
  @HttpCode(200)
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiZodBody(aiModelsInputSchema)
  async models(
    @CurrentStore() store: StoreContext,
    @Body(new ZodPipe(aiModelsInputSchema)) body: z.output<typeof aiModelsInputSchema>,
  ): Promise<AiModels> {
    return { models: await this.ai.models(store.id, body.provider, body.apiKey) };
  }

  @Put()
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(aiConnectionInputSchema)
  connect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Body(new ZodPipe(aiConnectionInputSchema)) body: z.output<typeof aiConnectionInputSchema>,
  ): Promise<AiConnection> {
    return this.ai.connect(store.id, body, user, meta);
  }

  @Delete()
  @HttpCode(204)
  @RequirePermission('settings:write')
  disconnect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.ai.disconnect(store.id, user, meta);
  }

  /** Product writing tools (multipart: `payload` JSON + optional `images`). */
  @Post('product')
  @HttpCode(200)
  @RequirePermission('products:write')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(AI_UPLOAD)
  async product(
    @CurrentStore() store: StoreContext,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ): Promise<AiProductSuggestion> {
    const input = aiPayload(aiProductInputSchema, body);
    return this.products.assist(store, input, await promptImages(files));
  }

  /** Ask the store analyst. */
  @Post('insights')
  @HttpCode(200)
  @RequirePermission('analytics:read')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiZodBody(aiInsightsInputSchema)
  chat(
    @CurrentStore() store: StoreContext,
    @Body(new ZodPipe(aiInsightsInputSchema)) body: z.output<typeof aiInsightsInputSchema>,
  ): Promise<AiInsightsReply> {
    return this.insights.chat(store, body);
  }
}
