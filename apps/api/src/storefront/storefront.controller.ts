import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import {
  addToCartInputSchema,
  blogListQuerySchema,
  type NewsletterSignup,
  newsletterSignupSchema,
  type Paginated,
  type BlogPostCard,
  type StorefrontBlogPost,
  type Cart,
  type CreatedCart,
  type Policy,
  type PolicyKind,
  policyKindSchema,
  type ProductCardPage,
  type Shop,
  STOREFRONT_HEADERS,
  PRODUCT_PREVIEW_HEADER,
  THEME_DRAFT_HEADER,
  type StorefrontCollection,
  type StorefrontCollectionsOverview,
  type StorefrontPage,
  type StorefrontSitemap,
  type StorefrontProduct,
  type StorefrontProductQuery,
  storefrontProductQuerySchema,
  storefrontPasswordInputSchema,
  updateCartLineInputSchema,
  type DeliveryCheck,
} from '@repo/contracts';
import type { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { ENV, type Env } from '../config/env.js';
import type { z } from 'zod';
import { Public } from '../auth/auth.guard.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { BlogService } from '../online-store/blog.service.js';
import { OnlineStoreService } from '../online-store/online-store.service.js';
import { CartService } from './cart.service.js';
import { StorefrontCatalogService } from './storefront-catalog.service.js';
import { ThemePreviewService } from './theme-preview.js';
import {
  AllowLockedStore,
  CartToken,
  CurrentShop,
  hasStorefrontAccess,
  StorefrontGuard,
} from './storefront.guard.js';
import type { ShopContext } from './store-resolver.js';

@ApiTags('Storefront')
@ApiHeader({ name: STOREFRONT_HEADERS.host, required: true })
@ApiHeader({ name: STOREFRONT_HEADERS.timestamp, required: true })
@ApiHeader({ name: STOREFRONT_HEADERS.signature, required: true })
@Public()
@UseGuards(StorefrontGuard)
@Controller('storefront')
export class StorefrontController {
  constructor(
    private readonly catalog: StorefrontCatalogService,
    private readonly carts: CartService,
    private readonly onlineStore: OnlineStoreService,
    private readonly blog: BlogService,
    private readonly preview: ThemePreviewService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Get('shop')
  @AllowLockedStore()
  async shop(@CurrentShop() shop: ShopContext, @Req() req: Request): Promise<Shop> {
    // The theme editor's preview frame sends a signed token: show the draft, even when locked.
    const token = req.headers[THEME_DRAFT_HEADER];
    const draft = await this.preview.draftFor(shop.id, Array.isArray(token) ? token[0] : token);
    if (draft) return this.catalog.shop({ ...shop, theme: draft }, false);
    return this.catalog.shop(
      shop,
      !hasStorefrontAccess(req, shop, this.env.STOREFRONT_SHARED_SECRET),
    );
  }

  /** Password page: exchanges the store password for an access token (kept in a cookie). */
  @Post('password')
  @AllowLockedStore()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodBody(storefrontPasswordInputSchema)
  password(
    @CurrentShop() shop: ShopContext,
    @Body(new ZodPipe(storefrontPasswordInputSchema))
    body: z.output<typeof storefrontPasswordInputSchema>,
  ): Promise<{ accessToken: string }> {
    return this.catalog.unlock(shop, body.password);
  }

  @Post('newsletter')
  @HttpCode(204)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiZodBody(newsletterSignupSchema)
  async newsletter(
    @CurrentShop() shop: ShopContext,
    @Body(new ZodPipe(newsletterSignupSchema)) body: NewsletterSignup,
  ): Promise<void> {
    await this.catalog.subscribe(shop, body.email);
  }

  @Get('sitemap')
  sitemap(@CurrentShop() shop: ShopContext): Promise<StorefrontSitemap> {
    return this.catalog.sitemap(shop);
  }

  @Get('products')
  products(
    @CurrentShop() shop: ShopContext,
    @Query(new ZodPipe(storefrontProductQuerySchema)) query: StorefrontProductQuery,
  ): Promise<ProductCardPage> {
    return this.catalog.listProducts(shop, query);
  }

  @Get('products/:handle')
  product(
    @CurrentShop() shop: ShopContext,
    @Param('handle') handle: string,
    @Req() req: Request,
  ): Promise<StorefrontProduct> {
    // Admin "Preview" links carry a signed token that also shows drafts and scheduled products.
    const raw = req.headers[PRODUCT_PREVIEW_HEADER];
    const token = Array.isArray(raw) ? raw[0] : raw;
    return this.catalog.getProduct(
      shop,
      handle.slice(0, 120),
      token && token.length <= 400 ? token : undefined,
    );
  }

  @Get('pages/:handle')
  page(@CurrentShop() shop: ShopContext, @Param('handle') handle: string): Promise<StorefrontPage> {
    return this.onlineStore.storefrontPage(shop.id, handle.slice(0, 120));
  }

  @Get('blog')
  blogPosts(
    @CurrentShop() shop: ShopContext,
    @Query(new ZodPipe(blogListQuerySchema)) query: z.output<typeof blogListQuerySchema>,
  ): Promise<Paginated<BlogPostCard>> {
    return this.blog.storefrontList(shop.id, query);
  }

  @Get('blog/:handle')
  blogPost(
    @CurrentShop() shop: ShopContext,
    @Param('handle') handle: string,
  ): Promise<StorefrontBlogPost> {
    return this.blog.storefrontPost(shop.id, handle.slice(0, 120));
  }

  @Get('policies/:kind')
  policy(
    @CurrentShop() shop: ShopContext,
    @Param('kind', new ZodPipe(policyKindSchema)) kind: PolicyKind,
  ): Promise<Policy> {
    return this.onlineStore.storefrontPolicy(shop.id, kind);
  }

  @Get('delivery/:pincode')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  delivery(
    @CurrentShop() shop: ShopContext,
    @Param('pincode') pincode: string,
  ): Promise<DeliveryCheck> {
    return this.catalog.deliveryCheck(shop, pincode.slice(0, 12));
  }

  @Get('collections')
  collections(@CurrentShop() shop: ShopContext): Promise<StorefrontCollection[]> {
    return this.catalog.collections(shop);
  }

  /** The collections index page: counts and covers in one request (audit PERFORMANCE-01). */
  @Get('collections-overview')
  collectionsOverview(@CurrentShop() shop: ShopContext): Promise<StorefrontCollectionsOverview> {
    return this.catalog.collectionsOverview(shop);
  }

  @Get('collections/:handle')
  collection(
    @CurrentShop() shop: ShopContext,
    @Param('handle') handle: string,
  ): Promise<StorefrontCollection> {
    return this.catalog.collection(shop, handle.slice(0, 120));
  }

  @Post('cart')
  createCart(@CurrentShop() shop: ShopContext): Promise<CreatedCart> {
    return this.carts.create(shop);
  }

  @Get('cart')
  @ApiHeader({ name: STOREFRONT_HEADERS.cart, required: true })
  cart(@CurrentShop() shop: ShopContext, @CartToken() token: string | null): Promise<Cart> {
    return this.carts.get(shop, token);
  }

  @Post('cart/lines')
  @ApiZodBody(addToCartInputSchema)
  addLine(
    @CurrentShop() shop: ShopContext,
    @CartToken() token: string | null,
    @Body(new ZodPipe(addToCartInputSchema)) body: z.output<typeof addToCartInputSchema>,
  ): Promise<Cart> {
    return this.carts.addLine(shop, token, body.variantId, body.quantity, body.customization);
  }

  @Patch('cart/lines/:lineId')
  @ApiZodBody(updateCartLineInputSchema)
  updateLine(
    @CurrentShop() shop: ShopContext,
    @CartToken() token: string | null,
    @Param('lineId', UuidParam) lineId: string,
    @Body(new ZodPipe(updateCartLineInputSchema)) body: z.output<typeof updateCartLineInputSchema>,
  ): Promise<Cart> {
    return this.carts.updateLine(shop, token, lineId, body.quantity);
  }

  @Delete('cart/lines/:lineId')
  removeLine(
    @CurrentShop() shop: ShopContext,
    @CartToken() token: string | null,
    @Param('lineId', UuidParam) lineId: string,
  ): Promise<Cart> {
    return this.carts.removeLine(shop, token, lineId);
  }
}
