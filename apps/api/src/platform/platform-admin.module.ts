import { Module } from '@nestjs/common';
import { StorefrontModule } from '../storefront/storefront.module.js';
import { BillingController, BillingWebhooksController } from './billing.controller.js';
import { TemplatePurchasesController } from './template-purchases.js';
import { PlatformAdminController, PlatformAdminGuard } from './platform-admin.controller.js';
import { PlatformAdminService } from './platform-admin.service.js';
import { PlatformCommerceController, PlatformCommerceService } from './platform-commerce.js';
import { SupportAccessController, SupportAccessService } from './platform-support-access.js';
import { OutboxService } from '../outbox/outbox.service.js';
import {
  MarketingController,
  MarketingUnsubscribeController,
  PlatformInvoicesController,
} from './marketing.controller.js';
import { PlatformInvoiceList } from './platform-invoice-list.js';
import { PublicPlansController } from './public-plans.controller.js';

@Module({
  imports: [StorefrontModule],
  controllers: [
    PlatformAdminController,
    PlatformCommerceController,
    SupportAccessController,
    BillingController,
    TemplatePurchasesController,
    BillingWebhooksController,
    PublicPlansController,
    MarketingController,
    MarketingUnsubscribeController,
    PlatformInvoicesController,
  ],
  providers: [
    PlatformAdminService,
    PlatformAdminGuard,
    PlatformCommerceService,
    SupportAccessService,
    PlatformInvoiceList,
    OutboxService,
  ],
})
export class PlatformAdminModule {}
