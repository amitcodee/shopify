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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  shippingConnectInputSchema,
  type ShippingOrderInfo,
  shippingSettingsInputSchema,
  type ShippingStatus,
} from '@repo/contracts';
import type { z } from 'zod';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';
import { ShippingAccountsService } from './shipping-accounts.service.js';

/** The store's Shiprocket account: confirmed orders are sent there to be shipped. */
@ApiTags('Shipping account')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/shipping-account')
export class ShippingAccountsController {
  constructor(private readonly shipping: ShippingAccountsService) {}

  @Get()
  @RequirePermission('settings:read')
  status(@CurrentStore() store: StoreContext): Promise<ShippingStatus> {
    return this.shipping.status(store.id);
  }

  @Put()
  @RequirePermission('settings:write')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @ApiZodBody(shippingConnectInputSchema)
  connect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Body(new ZodPipe(shippingConnectInputSchema))
    body: z.output<typeof shippingConnectInputSchema>,
  ): Promise<ShippingStatus> {
    return this.shipping.connect(store.id, body, user, meta);
  }

  @Put('settings')
  @RequirePermission('settings:write')
  @ApiZodBody(shippingSettingsInputSchema)
  settings(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Body(new ZodPipe(shippingSettingsInputSchema))
    body: z.output<typeof shippingSettingsInputSchema>,
  ): Promise<ShippingStatus> {
    return this.shipping.updateSettings(store.id, body, user, meta);
  }

  @Delete()
  @HttpCode(204)
  @RequirePermission('settings:write')
  async disconnect(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    await this.shipping.disconnect(store.id, user, meta);
  }

  @Get('orders/:orderId')
  @RequirePermission('orders:read')
  orderInfo(
    @CurrentStore() store: StoreContext,
    @Param('orderId', UuidParam) orderId: string,
  ): Promise<ShippingOrderInfo> {
    return this.shipping.orderInfo(store.id, orderId);
  }

  @Post('orders/:orderId')
  @HttpCode(200)
  @RequirePermission('orders:write')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  send(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
    @Param('orderId', UuidParam) orderId: string,
  ): Promise<ShippingOrderInfo> {
    return this.shipping.sendForOrder(store.id, orderId, user, meta);
  }
}
