import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  type CustomerAddress,
  customerAddressInputSchema,
  customerPasswordChangeInputSchema,
  customerProfileInputSchema,
  type CustomerWishlist,
  STOREFRONT_HEADERS,
} from '@repo/contracts';
import type { Request } from 'express';
import type { z } from 'zod';
import { Public } from '../auth/auth.guard.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { CurrentShop, StorefrontGuard } from '../storefront/storefront.guard.js';
import type { ShopContext } from '../storefront/store-resolver.js';
import { CustomerAccountService } from './customer-account.service.js';

function customerToken(req: Request): string | null {
  const value = req.headers[STOREFRONT_HEADERS.customer];
  const token = Array.isArray(value) ? value[0] : value;
  return token && token.length <= 200 ? token : null;
}

/** The signed-in shopper's profile, password, devices, address book and wishlist. */
@ApiTags('Storefront')
@Public()
@UseGuards(StorefrontGuard)
@Controller('storefront/customers/me')
export class CustomerAccountController {
  constructor(private readonly account: CustomerAccountService) {}

  @Put()
  @HttpCode(204)
  @ApiZodBody(customerProfileInputSchema)
  async profile(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Body(new ZodPipe(customerProfileInputSchema))
    body: z.output<typeof customerProfileInputSchema>,
  ): Promise<void> {
    await this.account.updateProfile(shop, customerToken(req), body);
  }

  @Post('password')
  @HttpCode(204)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiZodBody(customerPasswordChangeInputSchema)
  async password(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Body(new ZodPipe(customerPasswordChangeInputSchema))
    body: z.output<typeof customerPasswordChangeInputSchema>,
  ): Promise<void> {
    await this.account.changePassword(
      shop,
      customerToken(req),
      body.currentPassword,
      body.newPassword,
    );
  }

  @Post('logout-everywhere')
  @HttpCode(204)
  async logoutEverywhere(@CurrentShop() shop: ShopContext, @Req() req: Request): Promise<void> {
    await this.account.logoutEverywhere(shop, customerToken(req));
  }

  @Get('addresses')
  addresses(@CurrentShop() shop: ShopContext, @Req() req: Request): Promise<CustomerAddress[]> {
    return this.account.addresses(shop, customerToken(req));
  }

  @Post('addresses')
  @ApiZodBody(customerAddressInputSchema)
  createAddress(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Body(new ZodPipe(customerAddressInputSchema))
    body: z.output<typeof customerAddressInputSchema>,
  ): Promise<CustomerAddress> {
    return this.account.createAddress(shop, customerToken(req), body);
  }

  @Put('addresses/:id')
  @ApiZodBody(customerAddressInputSchema)
  updateAddress(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(customerAddressInputSchema))
    body: z.output<typeof customerAddressInputSchema>,
  ): Promise<CustomerAddress> {
    return this.account.updateAddress(shop, customerToken(req), id, body);
  }

  @Post('addresses/:id/default')
  @HttpCode(204)
  async setDefault(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.account.setDefaultAddress(shop, customerToken(req), id);
  }

  @Delete('addresses/:id')
  @HttpCode(204)
  async deleteAddress(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.account.deleteAddress(shop, customerToken(req), id);
  }

  @Get('wishlist')
  wishlist(@CurrentShop() shop: ShopContext, @Req() req: Request): Promise<CustomerWishlist> {
    return this.account.wishlist(shop, customerToken(req));
  }

  /** Just the saved product ids (product pages show a filled heart); empty when signed out. */
  @Get('wishlist/ids')
  wishlistIds(@CurrentShop() shop: ShopContext, @Req() req: Request): Promise<string[]> {
    return this.account.wishlistIds(shop, customerToken(req));
  }

  @Put('wishlist/:productId')
  @HttpCode(204)
  async addToWishlist(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<void> {
    await this.account.addToWishlist(shop, customerToken(req), productId);
  }

  @Delete('wishlist/:productId')
  @HttpCode(204)
  async removeFromWishlist(
    @CurrentShop() shop: ShopContext,
    @Req() req: Request,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<void> {
    await this.account.removeFromWishlist(shop, customerToken(req), productId);
  }
}
