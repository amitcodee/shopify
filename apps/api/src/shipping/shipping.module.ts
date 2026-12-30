import { Global, Module } from '@nestjs/common';
import { SHIPROCKET_CLIENT, ShiprocketClient } from './shiprocket-client.js';
import { ShippingAccountsController } from './shipping-accounts.controller.js';
import { ShippingAccountsService } from './shipping-accounts.service.js';
import { ShippingNotifier } from './shipping-notifier.js';

/**
 * Sending orders to the store's shipping service (Shiprocket). Global so the order code can
 * queue an order from its transaction and the job runner can send it.
 */
@Global()
@Module({
  controllers: [ShippingAccountsController],
  providers: [
    ShippingNotifier,
    ShippingAccountsService,
    { provide: SHIPROCKET_CLIENT, useClass: ShiprocketClient },
  ],
  exports: [ShippingNotifier, ShippingAccountsService, SHIPROCKET_CLIENT],
})
export class ShippingModule {}
