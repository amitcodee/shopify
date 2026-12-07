import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { StorefrontModule } from '../storefront/storefront.module.js';
import { AI_TRANSPORT, FetchAiTransport } from './ai-client.js';
import { AiController } from './ai.controller.js';
import { AiInsightsService } from './ai-insights.service.js';
import { AiProductService } from './ai-product.service.js';
import { AiService } from './ai.service.js';
import { PAGE_READER, SafePageReader } from './web-page.js';

/** Bring-your-own AI model and the AI apps built on it (design, insights, product tools). */
@Module({
  imports: [StorefrontModule, CatalogModule],
  controllers: [AiController],
  providers: [
    AiService,
    AiProductService,
    AiInsightsService,
    { provide: AI_TRANSPORT, useClass: FetchAiTransport },
    { provide: PAGE_READER, useClass: SafePageReader },
  ],
  exports: [AiService, PAGE_READER],
})
export class AiModule {}
