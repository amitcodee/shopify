import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ReviewRequestsService } from '../catalog/review-requests.service.js';
import { CheckoutRecoveryService } from '../checkout/checkout-recovery.service.js';
import { reportError } from '../common/error-reporting.js';
import { ENV, type Env, shouldRunJobs } from '../config/env.js';
import { OrderLifecycle } from '../orders/order-lifecycle.service.js';
import { OutboxProcessor } from '../outbox/outbox.service.js';
import { PaymentSyncService } from '../payments/payment-sync.service.js';
import { RefundSyncService } from '../payments/refund-sync.service.js';
import { MarketingService } from '../platform/marketing.service.js';
import { ShippingAccountsService } from '../shipping/shipping-accounts.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { BillingService } from '../platform/billing.service.js';
import { StoreClosureService } from '../stores/store-closure.service.js';
import { WebhooksService } from '../webhooks/webhooks.service.js';
import { MaintenanceService } from './maintenance.service.js';

/** Long-period jobs first run this long after boot, once the app has settled. */
const FIRST_RUN_DELAY_MS = 5 * 60_000;

/**
 * In-process scheduler for background work (see ADR 0003). Each job is guarded against
 * overlapping runs; several processes can run it safely (SKIP LOCKED / idempotent transitions).
 */
@Injectable()
export class JobsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private readonly timers: NodeJS.Timeout[] = [];
  private readonly firstRuns: NodeJS.Timeout[] = [];
  private readonly running = new Set<string>();

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly outbox: OutboxProcessor,
    private readonly lifecycle: OrderLifecycle,
    private readonly billing: BillingService,
    private readonly maintenance: MaintenanceService,
    private readonly recovery: CheckoutRecoveryService,
    private readonly webhooks: WebhooksService,
    private readonly closures: StoreClosureService,
    private readonly reviewRequests: ReviewRequestsService,
    private readonly refunds: RefundSyncService,
    private readonly marketing: MarketingService,
    private readonly whatsapp: WhatsappService,
    private readonly shipping: ShippingAccountsService,
    private readonly payments: PaymentSyncService,
  ) {}

  onApplicationBootstrap(): void {
    if (!shouldRunJobs(this.env)) return;
    this.every('outbox', 2_000, () => this.outbox.processBatch());
    this.every('webhooks', 5_000, () => this.webhooks.deliverDue());
    // One message per store per run: a slow, steady pace keeps the stores' numbers safe.
    this.every('whatsapp', 5_000, () => this.whatsapp.deliverDue());
    this.every('shipping-orders', 15_000, () => this.shipping.deliverDue());
    // Before orders expire: a paid order whose webhook never came must not be cancelled.
    this.every('payment-status', 30_000, () => this.payments.syncDue());
    this.every('expire-orders', 60_000, () => this.lifecycle.expireStaleOrders());
    this.every('checkout-recovery', 5 * 60_000, () => this.recovery.sendDue());
    this.every('review-requests', 60 * 60_000, () => this.reviewRequests.sendDue());
    this.every('refund-status', 15 * 60_000, () => this.refunds.syncDue());
    // Slow on purpose: at most 20 marketing emails a minute, within the daily limit.
    this.every('marketing', 60_000, () => this.marketing.sendDue());
    // Trials end, renewals land and grace periods run out on their own schedule: check often.
    this.every('billing', 10 * 60_000, () => this.billing.renewDue());
    // Long-period jobs also run shortly after boot: deploys and restarts come more often than
    // once a day, and a plain interval would then never fire (DB-01). Both are idempotent.
    this.every('cleanup', 24 * 60 * 60_000, () => this.maintenance.cleanup(), FIRST_RUN_DELAY_MS);
    this.every(
      'erase-closed-stores',
      6 * 60 * 60_000,
      () => this.closures.purgeDue(),
      FIRST_RUN_DELAY_MS,
    );
    this.every(
      'failed-outbox-alert',
      60 * 60_000,
      () => this.maintenance.checkFailedOutbox(),
      FIRST_RUN_DELAY_MS,
    );
    this.logger.log(
      'Background jobs started (outbox, failed-outbox alert, webhooks, WhatsApp messages, orders to shipping, unpaid order expiry, checkout recovery, review requests, refund status, marketing, billing, closed-store erasure)',
    );
  }

  onModuleDestroy(): void {
    for (const timer of this.timers) clearInterval(timer);
    for (const timer of this.firstRuns) clearTimeout(timer);
  }

  private every(name: string, ms: number, job: () => Promise<unknown>, firstRunMs?: number): void {
    const tick = () => {
      if (this.running.has(name)) return;
      this.running.add(name);
      job()
        .catch((error: unknown) => {
          this.logger.error(`Job ${name} failed: ${String(error)}`);
          reportError(error, { job: name });
        })
        .finally(() => this.running.delete(name));
    };
    const timer = setInterval(tick, ms);
    timer.unref();
    this.timers.push(timer);
    if (firstRunMs !== undefined) {
      const first = setTimeout(tick, firstRunMs);
      first.unref();
      this.firstRuns.push(first);
    }
  }
}
