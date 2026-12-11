import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CustomerAddress,
  type CustomerAddressInput,
  type CustomerProfileInput,
  type CustomerWishlist,
  MAX_CUSTOMER_ADDRESSES,
  MAX_WISHLIST_ITEMS,
} from '@repo/contracts';
import type { CustomerAddress as AddressRow, TenantTx } from '@repo/db';
import { PasswordService } from '../auth/password.service.js';
import { hashToken } from '../auth/session.service.js';
import { liveProductWhere } from '../catalog/product-visibility.js';
import { TenantDb } from '../database/database.module.js';
import { StorefrontCatalogService } from '../storefront/storefront-catalog.service.js';
import type { ShopContext } from '../storefront/store-resolver.js';
import { CustomerAuthService } from './customer-auth.service.js';

/**
 * The signed-in shopper's own account: profile, password, devices, address book and wishlist.
 * Every method resolves the customer from the session token, so one shopper never reaches
 * another's rows (and RLS keeps stores apart).
 */
@Injectable()
export class CustomerAccountService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly auth: CustomerAuthService,
    private readonly passwords: PasswordService,
    private readonly catalog: StorefrontCatalogService,
  ) {}

  // ── Profile & security ────────────────────────────────────────────────────

  async updateProfile(
    shop: ShopContext,
    token: string | null,
    input: CustomerProfileInput,
  ): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, (tx) =>
      tx.customer.update({
        where: { id: customer.id },
        data: { name: input.name, phone: input.phone, acceptsMarketing: input.acceptsMarketing },
      }),
    );
  }

  /** Changes the password and signs out every other device (this one stays signed in). */
  async changePassword(
    shop: ShopContext,
    token: string | null,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    const ok = customer.passwordHash
      ? await this.passwords.verify(customer.passwordHash, currentPassword)
      : false;
    if (!ok) throw new BadRequestException('Your current password is not right.');
    const passwordHash = await this.passwords.hash(newPassword);
    await this.tenantDb.run(shop.id, async (tx) => {
      await tx.customer.update({ where: { id: customer.id }, data: { passwordHash } });
      await tx.customerSession.deleteMany({
        where: {
          storeId: shop.id,
          customerId: customer.id,
          ...(token ? { tokenHash: { not: hashToken(token) } } : {}),
        },
      });
    });
  }

  /** Signs the customer out on every device, this one included. */
  async logoutEverywhere(shop: ShopContext, token: string | null): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, (tx) =>
      tx.customerSession.deleteMany({ where: { storeId: shop.id, customerId: customer.id } }),
    );
  }

  // ── Address book ──────────────────────────────────────────────────────────

  async addresses(shop: ShopContext, token: string | null): Promise<CustomerAddress[]> {
    const customer = await this.auth.requireCurrent(shop, token);
    const rows = await this.tenantDb.run(shop.id, (tx) =>
      tx.customerAddress.findMany({
        where: { storeId: shop.id, customerId: customer.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      }),
    );
    return rows.map(toAddress);
  }

  async createAddress(
    shop: ShopContext,
    token: string | null,
    input: CustomerAddressInput,
  ): Promise<CustomerAddress> {
    const customer = await this.auth.requireCurrent(shop, token);
    return this.tenantDb.run(shop.id, async (tx) => {
      await this.lockCustomer(tx, shop.id, customer.id);
      const count = await tx.customerAddress.count({
        where: { storeId: shop.id, customerId: customer.id },
      });
      if (count >= MAX_CUSTOMER_ADDRESSES) {
        throw new ConflictException(
          `You can save up to ${MAX_CUSTOMER_ADDRESSES} addresses. Delete one first.`,
        );
      }
      // The first address is the default one.
      const isDefault = input.isDefault || count === 0;
      if (isDefault) await this.clearDefault(tx, shop.id, customer.id);
      const row = await tx.customerAddress.create({
        data: { ...addressData(input), isDefault, storeId: shop.id, customerId: customer.id },
      });
      return toAddress(row);
    });
  }

  async updateAddress(
    shop: ShopContext,
    token: string | null,
    id: string,
    input: CustomerAddressInput,
  ): Promise<CustomerAddress> {
    const customer = await this.auth.requireCurrent(shop, token);
    return this.tenantDb.run(shop.id, async (tx) => {
      await this.lockCustomer(tx, shop.id, customer.id);
      const existing = await this.ownAddress(tx, shop.id, customer.id, id);
      // The default stays the default until another address takes over.
      const isDefault = existing.isDefault || input.isDefault;
      if (isDefault && !existing.isDefault) await this.clearDefault(tx, shop.id, customer.id);
      const row = await tx.customerAddress.update({
        where: { id: existing.id },
        data: { ...addressData(input), isDefault },
      });
      return toAddress(row);
    });
  }

  async setDefaultAddress(shop: ShopContext, token: string | null, id: string): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, async (tx) => {
      await this.lockCustomer(tx, shop.id, customer.id);
      const existing = await this.ownAddress(tx, shop.id, customer.id, id);
      await this.clearDefault(tx, shop.id, customer.id);
      await tx.customerAddress.update({ where: { id: existing.id }, data: { isDefault: true } });
    });
  }

  async deleteAddress(shop: ShopContext, token: string | null, id: string): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, async (tx) => {
      await this.lockCustomer(tx, shop.id, customer.id);
      const existing = await this.ownAddress(tx, shop.id, customer.id, id);
      await tx.customerAddress.delete({ where: { id: existing.id } });
      if (existing.isDefault) {
        // Another saved address (the oldest) becomes the default.
        const next = await tx.customerAddress.findFirst({
          where: { storeId: shop.id, customerId: customer.id },
          orderBy: { createdAt: 'asc' },
        });
        if (next) {
          await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
        }
      }
    });
  }

  /**
   * Address changes for one customer run one at a time, so the address cap and the single
   * default hold under parallel requests (a partial unique index backs the default too).
   */
  private async lockCustomer(tx: TenantTx, storeId: string, customerId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM "Customer" WHERE id = ${customerId}::uuid AND "storeId" = ${storeId}::uuid FOR UPDATE`;
  }

  private async ownAddress(
    tx: TenantTx,
    storeId: string,
    customerId: string,
    id: string,
  ): Promise<AddressRow> {
    const row = await tx.customerAddress.findFirst({ where: { id, storeId, customerId } });
    if (!row) throw new NotFoundException('Address not found.');
    return row;
  }

  private async clearDefault(tx: TenantTx, storeId: string, customerId: string): Promise<void> {
    await tx.customerAddress.updateMany({
      where: { storeId, customerId, isDefault: true },
      data: { isDefault: false },
    });
  }

  // ── Wishlist ──────────────────────────────────────────────────────────────

  async wishlist(shop: ShopContext, token: string | null): Promise<CustomerWishlist> {
    const customer = await this.auth.requireCurrent(shop, token);
    const rows = await this.tenantDb.run(shop.id, (tx) =>
      tx.wishlistItem.findMany({
        where: { storeId: shop.id, customerId: customer.id },
        orderBy: { createdAt: 'desc' },
        select: { productId: true },
      }),
    );
    const productIds = rows.map((r) => r.productId);
    return { productIds, items: await this.catalog.cards(shop, productIds) };
  }

  async wishlistIds(shop: ShopContext, token: string | null): Promise<string[]> {
    const customer = await this.auth.current(shop, token);
    if (!customer) return [];
    const rows = await this.tenantDb.run(shop.id, (tx) =>
      tx.wishlistItem.findMany({
        where: { storeId: shop.id, customerId: customer.id },
        select: { productId: true },
      }),
    );
    return rows.map((r) => r.productId);
  }

  async addToWishlist(shop: ShopContext, token: string | null, productId: string): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: productId, storeId: shop.id, ...liveProductWhere() },
        select: { id: true },
      });
      if (!product) throw new NotFoundException('Product not found.');
      const count = await tx.wishlistItem.count({
        where: { storeId: shop.id, customerId: customer.id },
      });
      if (count >= MAX_WISHLIST_ITEMS) {
        throw new ConflictException('Your wishlist is full. Remove a few items first.');
      }
      await tx.wishlistItem.upsert({
        where: { customerId_productId: { customerId: customer.id, productId } },
        create: { storeId: shop.id, customerId: customer.id, productId },
        update: {},
      });
    });
  }

  async removeFromWishlist(
    shop: ShopContext,
    token: string | null,
    productId: string,
  ): Promise<void> {
    const customer = await this.auth.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, (tx) =>
      tx.wishlistItem.deleteMany({
        where: { storeId: shop.id, customerId: customer.id, productId },
      }),
    );
  }
}

function addressData(input: CustomerAddressInput) {
  return {
    label: input.label || null,
    name: input.name,
    phone: input.phone,
    line1: input.line1,
    line2: input.line2 || null,
    city: input.city,
    region: input.region || null,
    postalCode: input.postalCode,
    country: input.country,
  };
}

function toAddress(row: AddressRow): CustomerAddress {
  return {
    id: row.id,
    label: row.label,
    name: row.name,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    region: row.region,
    postalCode: row.postalCode,
    country: row.country,
    isDefault: row.isDefault,
  };
}
