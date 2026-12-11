import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  cancelOrderInputSchema,
  deliveryUpdateInputSchema,
  fulfillInputSchema,
  type OrderBulkResult,
  orderBulkInputSchema,
  orderCommentInputSchema,
  orderTagsInputSchema,
  type OrderDetail,
  orderIdsQuerySchema,
  type OrderListItem,
  type OrderListQuery,
  orderListQuerySchema,
  type Paginated,
  refundInputSchema,
} from '@repo/contracts';
import type { z } from 'zod';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import {
  AllowBillingLocked,
  AllowClosedStore,
  RequirePermission,
  StoreAccessGuard,
} from '../tenancy/store-access.guard.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @RequirePermission('orders:read')
  list(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(orderListQuerySchema)) query: OrderListQuery,
  ): Promise<Paginated<OrderListItem>> {
    return this.orders.list(store.id, query);
  }

  @Get('export')
  // Merchants can take their data out even when billing lapsed or the store is closed.
  @AllowBillingLocked()
  @AllowClosedStore()
  @RequirePermission('orders:read')
  exportCsv(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Query(new ZodPipe(orderListQuerySchema)) query: OrderListQuery,
    @ReqMeta() meta: RequestMeta,
  ): Promise<{ filename: string; csv: string }> {
    return this.orders.exportCsv(store.id, query, user, meta);
  }

  /** Up to 100 orders in one call (bulk packing slips): `?ids=<uuid>,<uuid>`. */
  @Get('details')
  @RequirePermission('orders:read')
  getMany(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(orderIdsQuerySchema)) query: z.output<typeof orderIdsQuerySchema>,
  ): Promise<OrderDetail[]> {
    return this.orders.getMany(store.id, query.ids);
  }

  @Get(':orderId')
  @RequirePermission('orders:read')
  get(
    @CurrentStore() store: StoreContext,
    @Param('orderId', UuidParam) orderId: string,
  ): Promise<OrderDetail> {
    return this.orders.get(store.id, orderId);
  }

  @Post(':orderId/refunds')
  @RequirePermission('orders:write')
  @ApiZodBody(refundInputSchema)
  refund(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(refundInputSchema)) body: z.output<typeof refundInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.refund(store, orderId, body, user, meta);
  }

  @Post('bulk')
  @HttpCode(200)
  @RequirePermission('orders:write')
  @ApiZodBody(orderBulkInputSchema)
  bulk(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(orderBulkInputSchema)) body: z.output<typeof orderBulkInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderBulkResult> {
    return this.orders.bulk(store, body, user, meta);
  }

  @Put(':orderId/tags')
  @RequirePermission('orders:write')
  @ApiZodBody(orderTagsInputSchema)
  setTags(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(orderTagsInputSchema)) body: z.output<typeof orderTagsInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.setTags(store, orderId, body.tags, user, meta);
  }

  @Post(':orderId/comments')
  @RequirePermission('orders:write')
  @ApiZodBody(orderCommentInputSchema)
  comment(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(orderCommentInputSchema)) body: z.output<typeof orderCommentInputSchema>,
  ): Promise<OrderDetail> {
    return this.orders.addComment(store, orderId, body.message, user);
  }

  @Post(':orderId/fulfillments')
  @RequirePermission('orders:write')
  @ApiZodBody(fulfillInputSchema)
  fulfill(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(fulfillInputSchema)) body: z.output<typeof fulfillInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.fulfill(store, orderId, body, user, meta);
  }

  @Post(':orderId/fulfillments/:fulfillmentId/delivery')
  @HttpCode(200)
  @RequirePermission('orders:write')
  @ApiZodBody(deliveryUpdateInputSchema)
  updateDelivery(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Param('fulfillmentId', UuidParam) fulfillmentId: string,
    @Body(new ZodPipe(deliveryUpdateInputSchema))
    body: z.output<typeof deliveryUpdateInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.updateDelivery(store, orderId, fulfillmentId, body, user, meta);
  }

  @Post(':orderId/cash-collected')
  @HttpCode(200)
  @RequirePermission('orders:write')
  cashCollected(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.recordCashCollected(store, orderId, user, meta);
  }

  @Post(':orderId/cancel')
  @RequirePermission('orders:write')
  @ApiZodBody(cancelOrderInputSchema)
  cancel(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('orderId', UuidParam) orderId: string,
    @Body(new ZodPipe(cancelOrderInputSchema)) body: z.output<typeof cancelOrderInputSchema>,
    @ReqMeta() meta: RequestMeta,
  ): Promise<OrderDetail> {
    return this.orders.cancel(store, orderId, body, user, meta);
  }
}
