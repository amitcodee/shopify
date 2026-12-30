import { Global, Module } from '@nestjs/common';
import { StoreUrls } from '../orders/store-urls.js';
import { OpenwaGateway, WHATSAPP_GATEWAY } from './openwa-gateway.js';
import { WhatsappNotifier } from './whatsapp-notifier.js';
import { WhatsappController } from './whatsapp.controller.js';
import { WhatsappService } from './whatsapp.service.js';

/**
 * WhatsApp order updates through the platform's OpenWA gateway. Global so the order code can
 * queue messages from its transactions and the job runner can deliver them.
 */
@Global()
@Module({
  controllers: [WhatsappController],
  providers: [
    StoreUrls,
    WhatsappNotifier,
    WhatsappService,
    { provide: WHATSAPP_GATEWAY, useClass: OpenwaGateway },
  ],
  exports: [WhatsappNotifier, WhatsappService, WHATSAPP_GATEWAY],
})
export class WhatsappModule {}
