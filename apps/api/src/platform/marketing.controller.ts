import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  checkoutReminderInputSchema,
  importLeadsInputSchema,
  leadQuerySchema,
  type MarketingContent,
  marketingContentSchema,
  platformInvoiceQuerySchema,
  sendCampaignInputSchema,
} from '@repo/contracts';
import type { z } from 'zod';
import { Public } from '../auth/auth.guard.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { MarketingService } from './marketing.service.js';
import { PlatformAdminGuard } from './platform-admin.controller.js';
import { PlatformInvoiceList } from './platform-invoice-list.js';

@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform/marketing')
export class MarketingController {
  constructor(private readonly marketing: MarketingService) {}

  @Get()
  overview() {
    return this.marketing.overview();
  }

  @Post('campaigns')
  @ApiZodBody(sendCampaignInputSchema)
  send(
    @Body(new ZodPipe(sendCampaignInputSchema)) body: z.output<typeof sendCampaignInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.marketing.sendCampaign(body, user, meta);
  }

  @Post('campaigns/:campaignId/stop')
  @HttpCode(204)
  stop(
    @Param('campaignId', UuidParam) campaignId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.marketing.stop(campaignId, user, meta);
  }

  @Post('test')
  @HttpCode(204)
  @ApiZodBody(marketingContentSchema)
  test(
    @Body(new ZodPipe(marketingContentSchema)) body: MarketingContent,
    @CurrentUser() user: AuthUser,
  ) {
    return this.marketing.sendTest(body, user);
  }

  @Put('checkout-reminder')
  @HttpCode(204)
  @ApiZodBody(checkoutReminderInputSchema)
  reminder(
    @Body(new ZodPipe(checkoutReminderInputSchema))
    body: z.output<typeof checkoutReminderInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.marketing.saveReminder(body, user, meta);
  }

  @Get('leads')
  leads(@Query(new ZodPipe(leadQuerySchema)) query: z.output<typeof leadQuerySchema>) {
    return this.marketing.leads(query);
  }

  @Post('leads')
  @ApiZodBody(importLeadsInputSchema)
  importLeads(
    @Body(new ZodPipe(importLeadsInputSchema)) body: z.output<typeof importLeadsInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.marketing.importLeads(body, user, meta);
  }

  @Delete('leads/:leadId')
  @HttpCode(204)
  deleteLead(
    @Param('leadId', UuidParam) leadId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.marketing.deleteLead(leadId, user, meta);
  }
}

@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform/invoices')
export class PlatformInvoicesController {
  constructor(private readonly invoices: PlatformInvoiceList) {}

  @Get()
  list(
    @Query(new ZodPipe(platformInvoiceQuerySchema))
    query: z.output<typeof platformInvoiceQuerySchema>,
  ) {
    return this.invoices.list(query);
  }

  @Get(':invoiceId/pdf')
  pdf(@Param('invoiceId', UuidParam) invoiceId: string) {
    return this.invoices.pdf(invoiceId);
  }
}

@ApiTags('Public')
@Public()
@Controller('public/marketing')
export class MarketingUnsubscribeController {
  constructor(private readonly marketing: MarketingService) {}

  /** The unsubscribe link in a marketing email (the id is random, so it works as the token). */
  @Post('unsubscribe/:deliveryId')
  @HttpCode(204)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  unsubscribe(@Param('deliveryId', UuidParam) deliveryId: string) {
    return this.marketing.unsubscribe(deliveryId);
  }
}
