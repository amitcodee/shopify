import { Inject, Injectable, Optional } from '@nestjs/common';
import { parseStoreApps, parseTheme, type StoreApps, type Theme } from '@repo/contracts';
import type { PrismaClient } from '@repo/db';
import { CacheBus } from '../cache/cache.module.js';
import { ENV, type Env } from '../config/env.js';
import { APP_DB } from '../database/database.module.js';
import {
  convertAmount,
  convertPrice,
  type PresentmentCurrency,
  presentmentCurrencySchema,
} from '@repo/contracts';
import { z } from 'zod';

export interface ShopContext {
  id: string;
  name: string;
  subdomain: string;
  currency: string;
  contactEmail: string;
  theme: Theme;
  /** Installed storefront apps. */
  apps: StoreApps;
  /** Set while the store is password protected; changes whenever the password changes. */
  accessVersion: string | null;
  passwordMessage: string;
  /** The store's own currency; `currency` is the shopper's presentment currency. */
  baseCurrency: string;
  /** Conversion for this request (null when the shopper uses the store currency). */
  presentment: PresentmentCurrency | null;
  /** Extra currencies the store sells in. */
  presentmentCurrencies: PresentmentCurrency[];
  /** Prices and shipping rates already include tax (GST-inclusive / MRP). */
  pricesIncludeTax: boolean;
}

const storedCurrencies = z.array(presentmentCurrencySchema).catch([]);

/** Product price as this shopper sees it (converted and rounded per the store's rule). */
export function shopPrice(shop: ShopContext, amount: number): number {
  const p = shop.presentment;
  return p ? convertPrice(amount, shop.baseCurrency, p.currency, p.rate, p.rounding) : amount;
}

/** Other amounts (shipping, fixed discounts) converted exactly. */
export function shopAmount(shop: ShopContext, amount: number): number {
  const p = shop.presentment;
  return p ? convertAmount(amount, shop.baseCurrency, p.currency, p.rate) : amount;
}

/** The request's shop in the shopper's chosen currency (if the store enabled it). */
export function withPresentment(shop: ShopContext, requested: string | undefined): ShopContext {
  const choice = requested?.toUpperCase();
  const match = shop.presentmentCurrencies.find((c) => c.currency === choice);
  return match ? { ...shop, currency: match.currency, presentment: match } : shop;
}

const CACHE_TTL_MS = 30_000;
/** Shared (Redis) entries live longer: every write that changes routing bumps their version. */
const SHARED_TTL_MS = 5 * 60_000;
/** Cache topic for host to store routing (status, billing lock, theme, domains). */
export const STORE_ROUTING = 'store-routing';

/** Normalizes a Host header value: lowercase, no port, no trailing dot. */
export function normalizeHost(host: string): string {
  const lower = host.trim().toLowerCase();
  const withoutPort = lower.startsWith('[') ? lower : lower.replace(/:\d+$/, '');
  return withoutPort.replace(/\.$/, '');
}

/**
 * Maps a storefront hostname to an ACTIVE store: `<subdomain>.<root domain>` or (Phase 6) a
 * verified custom domain. Results are cached in process (30s) and, with Redis, shared by all
 * instances; any change that affects routing invalidates both everywhere at once.
 */
@Injectable()
export class StoreResolver {
  private readonly root: string;
  private readonly cache = new Map<string, { value: ShopContext | null; expires: number }>();

  constructor(
    @Inject(APP_DB) private readonly db: PrismaClient,
    @Inject(ENV) env: Env,
    @Optional() @Inject(CacheBus) private readonly bus: CacheBus | null = null,
  ) {
    this.root = normalizeHost(env.STOREFRONT_ROOT_DOMAIN);
    bus?.on(STORE_ROUTING, () => this.cache.clear());
  }

  async resolve(rawHost: string): Promise<ShopContext | null> {
    const host = normalizeHost(rawHost);
    const cached = this.cache.get(host);
    if (cached && cached.expires > Date.now()) return cached.value;

    const version = this.bus ? await this.bus.version(STORE_ROUTING) : null;
    const sharedKey = version === null ? null : `${STORE_ROUTING}:${version}:${host}`;
    const shared = sharedKey
      ? await this.bus?.getJson<{ v: ShopContext | null }>(sharedKey)
      : undefined;
    const value = shared ? shared.v : await this.lookup(host);
    if (sharedKey && !shared) await this.bus?.setJson(sharedKey, { v: value }, SHARED_TTL_MS);

    this.cache.set(host, { value, expires: Date.now() + CACHE_TTL_MS });
    if (this.cache.size > 5000) this.cache.delete(this.cache.keys().next().value as string);
    return value;
  }

  /** Forgets every cached route, on this instance and (with Redis) on all others. */
  invalidate(): void {
    this.cache.clear();
    void this.bus?.invalidate(STORE_ROUTING);
  }

  private async lookup(host: string): Promise<ShopContext | null> {
    const suffix = `.${this.root}`;
    if (!host.endsWith(suffix)) return this.lookupCustomDomain(host);

    const subdomain = host.slice(0, -suffix.length);
    // Deeper names under the root (e.g. www.brand.localhost in development) can be custom domains.
    if (!subdomain) return null;
    if (subdomain.includes('.')) return this.lookupCustomDomain(host);
    const store = await this.db.store.findUnique({ where: { subdomain } });
    // Suspended, closed and billing-locked stores are offline.
    return store && store.status === 'ACTIVE' && !store.billingLocked
      ? this.toContext(store)
      : null;
  }

  /** Verified custom domains (Phase 6). */
  protected async lookupCustomDomain(host: string): Promise<ShopContext | null> {
    // Several stores may have claimed a hostname; only the (single) verified claim routes.
    const domain = await this.db.domain.findFirst({
      where: { hostname: host, verifiedAt: { not: null } },
      include: { store: true },
    });
    if (!domain || domain.store.status !== 'ACTIVE' || domain.store.billingLocked) return null;
    return this.toContext(domain.store);
  }

  protected toContext(store: {
    id: string;
    name: string;
    subdomain: string;
    currency: string;
    contactEmail: string;
    themePreset: string;
    themeSettings: unknown;
    passwordProtected: boolean;
    storefrontPasswordChangedAt: Date | null;
    passwordMessage: string;
    presentmentCurrencies: unknown;
    apps: unknown;
    pricesIncludeTax: boolean;
  }): ShopContext {
    return {
      id: store.id,
      name: store.name,
      subdomain: store.subdomain,
      currency: store.currency,
      contactEmail: store.contactEmail,
      theme: parseTheme(store.themePreset, store.themeSettings),
      apps: parseStoreApps(store.apps),
      accessVersion:
        store.passwordProtected && store.storefrontPasswordChangedAt
          ? store.storefrontPasswordChangedAt.toISOString()
          : null,
      passwordMessage: store.passwordMessage,
      baseCurrency: store.currency,
      presentment: null,
      presentmentCurrencies: storedCurrencies
        .parse(store.presentmentCurrencies)
        .filter((c) => c.currency !== store.currency),
      pricesIncludeTax: store.pricesIncludeTax,
    };
  }
}
