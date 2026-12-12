import type { IncomingHttpHeaders } from 'node:http';

export interface CreatePaymentInput {
  storeId: string;
  orderId: string;
  orderNumber: number;
  amount: number;
  currency: string;
  email: string;
  /** From the shipping address; some gateways require them. */
  phone?: string;
  customerName?: string;
  /** Where the provider sends the shopper after paying / cancelling. */
  successUrl: string;
  cancelUrl: string;
  idempotencyKey: string;
  /**
   * When the order stops waiting for this payment (it is then cancelled and its stock released).
   * Providers that can expire a session make it end then too, so nobody pays a cancelled order.
   */
  expiresAt?: Date | null;
  /**
   * The store's connected account receives the sale minus the platform fee. Null when the payment
   * runs on the merchant's own keys and settles in their account directly.
   */
  destination: { accountId: string; applicationFee: number } | null;
}

export interface CreatedPayment {
  providerRef: string;
  checkoutUrl: string;
  /** For flows that come back through us first (sandbox, PayU, PayPal): the final stop. */
  returnUrl?: string;
}

export type WebhookOutcome =
  | {
      kind: 'payment_succeeded';
      eventId: string;
      type: string;
      providerRef: string;
      providerPaymentId: string | null;
      amount: number;
      currency: string;
    }
  | { kind: 'payment_failed'; eventId: string; type: string; providerRef: string }
  | {
      kind: 'dispute';
      eventId: string;
      type: string;
      /** The disputed charge (same id we store as Payment.providerPaymentId). */
      providerPaymentId: string;
      dispute: DisputeUpdate;
    }
  | {
      /** A refund the provider first reported as pending has now settled or failed. */
      kind: 'refund_updated';
      eventId: string;
      type: string;
      /** The provider's refund id (stored as Refund.providerRef). */
      refundRef: string;
      /** The refunded charge, to scope the lookup to its store. */
      providerPaymentId: string | null;
      status: 'SUCCEEDED' | 'FAILED';
    }
  | { kind: 'ignored'; eventId: string; type: string };

export type DisputeStatus = 'NEEDS_RESPONSE' | 'UNDER_REVIEW' | 'WON' | 'LOST';

export interface DisputeUpdate {
  id: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: DisputeStatus;
  evidenceDueBy: Date | null;
}

export interface RefundRequest {
  providerRef: string;
  providerPaymentId: string | null;
  amount: number;
  currency: string;
  idempotencyKey: string;
  /** Destination charge: pull the refund back from the connected account (and refund the fee). */
  reverseTransfer: boolean;
}

export interface RefundResult {
  providerRef: string;
  status: 'SUCCEEDED' | 'PENDING' | 'FAILED';
}

/**
 * Port for card payments. Card data never touches our servers: shoppers pay on a
 * provider-hosted page (PCI SAQ-A); we only store provider references.
 */
export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatedPayment>;
  /** Verifies the signature and normalizes the event; throws on an invalid signature. */
  parseWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookOutcome;
  refund(request: RefundRequest): Promise<RefundResult>;
}

export const PAYMENT_PROVIDERS = Symbol('PAYMENT_PROVIDERS');

export class InvalidWebhookError extends Error {}
