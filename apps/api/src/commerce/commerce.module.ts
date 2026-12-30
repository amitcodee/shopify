import { Module } from '@nestjs/common';
import { AnalyticsController, AnalyticsService } from '../analytics/analytics.js';
import { AuthModule } from '../auth/auth.module.js';
import {
  AbandonedCheckoutsController,
  CartRecoveryController,
} from '../checkout/checkout-recovery.controller.js';
import { CheckoutRecoveryService } from '../checkout/checkout-recovery.service.js';
import { CheckoutController } from '../checkout/checkout.controller.js';
import { CheckoutService } from '../checkout/checkout.service.js';
import { CustomerAccountController } from '../customers/customer-account.controller.js';
import { CustomerAccountService } from '../customers/customer-account.service.js';
import { CustomerAuthService } from '../customers/customer-auth.service.js';
import { AdminCustomersController, AdminCustomersService } from '../customers/customers.admin.js';
import {
  CustomerPrivacyController,
  CustomerPrivacyService,
} from '../customers/customer-privacy.js';
import { SegmentsController, SegmentsService } from '../customers/segments.js';
import { MaintenanceService } from '../jobs/maintenance.service.js';
import { JobsService } from '../jobs/jobs.service.js';
import { OrdersCoreModule } from '../orders/orders-core.module.js';
import { DraftOrdersController, InvoicesController } from '../orders/draft-orders.controller.js';
import { DraftOrdersService } from '../orders/draft-orders.service.js';
import { OrdersController } from '../orders/orders.controller.js';
import { OrdersService } from '../orders/orders.service.js';
import {
  CourierUpdatesController,
  CourierWebhookController,
} from '../courier/courier-updates.controller.js';
import { CourierUpdatesService } from '../courier/courier-updates.service.js';
import {
  ProductReviewsService,
  ReviewsController,
  StorefrontRecentReviewsController,
  StorefrontReviewsController,
} from '../catalog/product-reviews.js';
import {
  ReviewRequestsService,
  StorefrontReviewEmailsController,
} from '../catalog/review-requests.service.js';
import { GstReturnsController, GstReturnsService } from '../orders/gst-returns.js';
import {
  StorefrontInvoicesController,
  TaxInvoicesController,
  TaxInvoicesService,
} from '../orders/tax-invoices.js';
import { CustomerReturnsController, ReturnsController, ReturnsService } from '../orders/returns.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { PaymentSyncService } from '../payments/payment-sync.service.js';
import { RefundSyncService } from '../payments/refund-sync.service.js';
import { StorefrontModule } from '../storefront/storefront.module.js';
import { StoresModule } from '../stores/stores.module.js';
import { DeveloperModule } from '../webhooks/developer.js';

/** Checkout, orders, customers, analytics and the background jobs that serve them. */
@Module({
  imports: [
    AuthModule,
    StorefrontModule,
    StoresModule,
    PaymentsModule,
    OrdersCoreModule,
    DeveloperModule,
  ],
  controllers: [
    CheckoutController,
    CartRecoveryController,
    AbandonedCheckoutsController,
    OrdersController,
    ReturnsController,
    CustomerReturnsController,
    DraftOrdersController,
    InvoicesController,
    TaxInvoicesController,
    GstReturnsController,
    ReviewsController,
    StorefrontRecentReviewsController,
    StorefrontReviewsController,
    StorefrontReviewEmailsController,
    StorefrontInvoicesController,
    AdminCustomersController,
    CustomerAccountController,
    SegmentsController,
    CustomerPrivacyController,
    AnalyticsController,
    CourierUpdatesController,
    CourierWebhookController,
  ],
  providers: [
    CheckoutService,
    CheckoutRecoveryService,
    CustomerAuthService,
    CustomerAccountService,
    OrdersService,
    TaxInvoicesService,
    GstReturnsService,
    ProductReviewsService,
    ReviewRequestsService,
    ReturnsService,
    DraftOrdersService,
    AdminCustomersService,
    SegmentsService,
    AnalyticsService,
    JobsService,
    RefundSyncService,
    PaymentSyncService,
    CustomerPrivacyService,
    MaintenanceService,
    CourierUpdatesService,
  ],
})
export class CommerceModule {}
