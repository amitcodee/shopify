import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type WhatsappMessage,
  type WhatsappOrderInfo,
  type WhatsappPairing,
  whatsappPairingInputSchema,
  type WhatsappQr,
  whatsappSendInputSchema,
  whatsappSettingsInputSchema,
  type WhatsappStatus,
  whatsappTestInputSchema,
} from '@repo/contracts';
import type { z } from 'zod';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { WhatsappService } from './whatsapp.service.js';

/** WhatsApp order updates: the store's linked number, its settings and manual sends. */
@ApiTags('WhatsApp')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/whatsapp')
export class WhatsappController {
  constructor(private readonly whatsapp: WhatsappService) {}

  @Get()
  @RequirePermission('settings:read')
  status(@CurrentStore() store: StoreContext): Promise<WhatsappStatus> {
    return this.whatsapp.status(store.id);
  }

  /** Starts linking the store's number; the QR or a pairing code follows. */
  @Post('connect')
  @HttpCode(200)
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  connect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<WhatsappStatus> {
    return this.whatsapp.connect(store.id, user, meta);
  }

  /** Polled while the merchant scans. */
  @Get('qr')
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  qr(@CurrentStore() store: StoreContext): Promise<WhatsappQr> {
    return this.whatsapp.qr(store.id);
  }

  @Post('pairing-code')
  @HttpCode(200)
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiZodBody(whatsappPairingInputSchema)
  pairingCode(
    @CurrentStore() store: StoreContext,
    @Body(new ZodPipe(whatsappPairingInputSchema))
    body: z.output<typeof whatsappPairingInputSchema>,
  ): Promise<WhatsappPairing> {
    return this.whatsapp.pairingCode(store.id, body.phone);
  }

  @Put('settings')
  @RequirePermission('settings:write')
  @ApiZodBody(whatsappSettingsInputSchema)
  settings(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Body(new ZodPipe(whatsappSettingsInputSchema))
    body: z.output<typeof whatsappSettingsInputSchema>,
  ): Promise<WhatsappStatus> {
    return this.whatsapp.updateSettings(store.id, body.auto, user, meta);
  }

  @Delete()
  @HttpCode(204)
  @RequirePermission('settings:write')
  disconnect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.whatsapp.disconnect(store.id, user, meta);
  }

  @Post('test')
  @HttpCode(204)
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiZodBody(whatsappTestInputSchema)
  test(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(whatsappTestInputSchema)) body: z.output<typeof whatsappTestInputSchema>,
  ): Promise<void> {
    return this.whatsapp.sendTest(store.id, body.phone, user);
  }

  /** Recent messages, newest first. */
  @Get('messages')
  @RequirePermission('settings:read')
  messages(@CurrentStore() store: StoreContext): Promise<WhatsappMessage[]> {
    return this.whatsapp.messages(store.id);
  }

  @Get('orders/:orderId')
  @RequirePermission('orders:read')
  orderInfo(
    @CurrentStore() store: StoreContext,
    @Param('orderId', UuidParam) orderId: string,
  ): Promise<WhatsappOrderInfo> {
    return this.whatsapp.orderInfo(store.id, orderId);
  }

  /** Sends one message about the order by hand. */
  @Post('orders/:orderId')
  @HttpCode(200)
  @RequirePermission('orders:write')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiZodBody(whatsappSendInputSchema)
  send(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(whatsappSendInputSchema)) body: z.output<typeof whatsappSendInputSchema>,
  ): Promise<WhatsappOrderInfo> {
    return this.whatsapp.sendForOrder(store.id, orderId, body.kind, user, meta);
  }
}
