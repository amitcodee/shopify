import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../config/env.js';

/**
 * Why a call to the shipping service failed. `auth`: the login no longer works. `invalid`: the
 * service refused this order as it is (sending it again changes nothing). `unavailable`: down,
 * busy or unreachable (worth another try).
 */
export class ShippingError extends Error {
  constructor(
    readonly kind: 'auth' | 'invalid' | 'unavailable',
    message: string,
  ) {
    super(message);
  }
}

export interface PickupLocation {
  /** The address's nickname at the service: what an order names as its pickup location. */
  name: string;
  primary: boolean;
}

/** An order as Shiprocket's "create order" takes it (apidocs.shiprocket.in, createOrder). */
export interface ShiprocketOrder {
  order_id: string;
  order_date: string;
  pickup_location: string;
  billing_customer_name: string;
  billing_last_name: string;
  billing_address: string;
  billing_address_2?: string;
  billing_city: string;
  billing_pincode: string;
  billing_state: string;
  billing_country: string;
  billing_email: string;
  billing_phone: string;
  shipping_is_billing: true;
  order_items: {
    name: string;
    sku: string;
    units: number;
    selling_price: number;
    discount?: number;
    hsn?: string;
  }[];
  payment_method: 'COD' | 'Prepaid';
  shipping_charges?: number;
  sub_total: number;
  length: number;
  breadth: number;
  height: number;
  weight: number;
}

export interface ShippingClient {
  /** Signs in as the store's API user. The token lasts about ten days. */
  login(email: string, password: string): Promise<string>;
  pickupLocations(token: string): Promise<PickupLocation[]>;
  /**
   * Creates the order. Sending the same `order_id` again returns the existing order unchanged,
   * so a retry never makes a second one.
   */
  createOrder(
    token: string,
    order: ShiprocketOrder,
  ): Promise<{ orderId: string; shipmentId: string | null }>;
}
export const SHIPROCKET_CLIENT = Symbol('SHIPROCKET_CLIENT');

const BASE = 'https://apiv2.shiprocket.in/v1/external';
const TIMEOUT_MS = 20_000;

function text(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Shiprocket's message, with its per-field reasons when it gives them. */
function reason(body: unknown): string {
  const b = (body ?? {}) as { message?: unknown; errors?: unknown };
  const fields =
    b.errors && typeof b.errors === 'object'
      ? Object.values(b.errors as Record<string, unknown>)
          .flatMap((v): unknown[] => (Array.isArray(v) ? (v as unknown[]) : [v]))
          .filter((v): v is string => typeof v === 'string')
      : [];
  const message = fields.length > 0 ? fields.join(' ') : (text(b.message) ?? 'Request refused.');
  return message.slice(0, 300);
}

@Injectable()
export class ShiprocketClient implements ShippingClient {
  private readonly base: string;

  constructor(@Inject(ENV) env: Env) {
    this.base = (env.SHIPROCKET_API_URL ?? BASE).replace(/\/+$/, '');
  }

  private async call(
    method: 'GET' | 'POST',
    path: string,
    options: { token?: string; body?: unknown } = {},
  ): Promise<unknown> {
    let res: Response;
    try {
      res = await fetch(`${this.base}${path}`, {
        method,
        headers: {
          accept: 'application/json',
          ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ShippingError('unavailable', 'Could not reach Shiprocket.');
    }
    const raw = await res.text().catch(() => '');
    let body: unknown = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      body = null;
    }
    if (res.ok) return body;
    if (res.status === 401 || res.status === 403) throw new ShippingError('auth', reason(body));
    if (res.status === 429 || res.status >= 500) {
      throw new ShippingError('unavailable', `Shiprocket is busy (HTTP ${res.status}).`);
    }
    throw new ShippingError('invalid', reason(body));
  }

  async login(email: string, password: string): Promise<string> {
    let body: unknown;
    try {
      body = await this.call('POST', '/auth/login', { body: { email, password } });
    } catch (error) {
      // A wrong password comes back as a plain 400.
      if (error instanceof ShippingError && error.kind === 'invalid') {
        throw new ShippingError('auth', error.message);
      }
      throw error;
    }
    const token = text((body as { token?: unknown } | null)?.token);
    if (!token) throw new ShippingError('auth', 'Shiprocket did not accept this login.');
    return token;
  }

  async pickupLocations(token: string): Promise<PickupLocation[]> {
    const body = await this.call('GET', '/settings/company/pickup', { token });
    const list = (body as { data?: { shipping_address?: unknown } } | null)?.data?.shipping_address;
    if (!Array.isArray(list)) return [];
    return list.flatMap((entry) => {
      const e = (entry ?? {}) as Record<string, unknown>;
      const name = text(e.pickup_location);
      // Status 2 is how Shiprocket marks an active address; anything it does not send is kept.
      if (!name || (e.status !== undefined && Number(e.status) === 0)) return [];
      return [{ name, primary: Number(e.is_primary_location) === 1 }];
    });
  }

  async createOrder(
    token: string,
    order: ShiprocketOrder,
  ): Promise<{ orderId: string; shipmentId: string | null }> {
    const body = await this.call('POST', '/orders/create/adhoc', { token, body: order });
    const b = (body ?? {}) as Record<string, unknown>;
    const orderId = text(b.order_id);
    // A refusal can arrive as a 200 with only a message (for example no pickup address yet).
    if (!orderId) throw new ShippingError('invalid', reason(body));
    return { orderId, shipmentId: text(b.shipment_id) };
  }
}
