import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import {
  courierConnectInputSchema,
  type CourierEventResult,
  type CourierLink,
  type CourierOverview,
  type CourierSecret,
  courierSettingsInputSchema,
} from '@repo/contracts';
import type { z } from 'zod';
import { Public } from '../auth/auth.guard.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { CourierUpdatesService } from './courier-updates.service.js';

/** The store's courier webhooks: orders that follow the parcel on their own. */
@ApiTags('Courier updates')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/courier-updates')
export class CourierUpdatesController {
  constructor(private readonly courier: CourierUpdatesService) {}

  @Get()
  @RequirePermission('settings:read')
  overview(@CurrentStore() store: StoreContext): Promise<CourierOverview> {
    return this.courier.overview(store.id);
  }

  @Post()
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(courierConnectInputSchema)
  connect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Body(new ZodPipe(courierConnectInputSchema)) body: z.output<typeof courierConnectInputSchema>,
  ): Promise<CourierSecret> {
    return this.courier.connect(store.id, body.provider, user, meta);
  }

  @Post(':linkId/token')
  @HttpCode(200)
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  rotate(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Param('linkId', UuidParam) linkId: string,
  ): Promise<CourierSecret> {
    return this.courier.rotateToken(store.id, linkId, user, meta);
  }

  @Put(':linkId')
  @RequirePermission('settings:write')
  @ApiZodBody(courierSettingsInputSchema)
  settings(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Param('linkId', UuidParam) linkId: string,
    @Body(new ZodPipe(courierSettingsInputSchema))
    body: z.output<typeof courierSettingsInputSchema>,
  ): Promise<CourierLink> {
    return this.courier.updateSettings(store.id, linkId, body, user, meta);
  }

  @Delete(':linkId')
  @HttpCode(204)
  @RequirePermission('settings:write')
  async remove(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Param('linkId', UuidParam) linkId: string,
  ): Promise<void> {
    await this.courier.remove(store.id, linkId, user, meta);
  }
}

function first(value: string | string[] | undefined): string | null {
  const one = Array.isArray(value) ? value[0] : value;
  return one && one.length <= 300 ? one : null;
}

/**
 * Where couriers post parcel updates. The token comes in `x-api-key` (Shiprocket's default) or
 * `Authorization`, with or without "Bearer".
 */
@ApiTags('Webhooks')
@Public()
@SkipThrottle()
@Controller('webhooks/courier')
export class CourierWebhookController {
  constructor(private readonly courier: CourierUpdatesService) {}

  @Post(':linkId')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  receive(
    @Param('linkId') linkId: string,
    @Headers('x-api-key') apiKey: string | string[] | undefined,
    @Headers('authorization') authorization: string | string[] | undefined,
    @Body() body: unknown,
  ): Promise<{ ok: true; result: CourierEventResult }> {
    const token = first(apiKey) ?? first(authorization)?.replace(/^Bearer\s+/i, '') ?? null;
    return this.courier.receive(linkId, token, body);
  }
}
