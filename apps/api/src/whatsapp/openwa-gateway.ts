import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../config/env.js';

/**
 * The platform's OpenWA gateway (https://github.com/rmyndharis/OpenWA): one WhatsApp session per
 * store. The gateway URL comes from configuration, never from a merchant, and the interface is
 * injectable so tests never reach a real gateway.
 */

/** Session states as the gateway reports them. */
export type GatewaySessionStatus =
  | 'created'
  | 'initializing'
  | 'qr_ready'
  | 'authenticating'
  | 'ready'
  | 'disconnected'
  | 'action_required'
  | 'failed';

export interface GatewaySession {
  id: string;
  status: GatewaySessionStatus;
  phone: string | null;
  lastError: string | null;
}

/**
 * - `not_ready`: the session is not connected right now; the message can go later
 * - `unreachable_recipient`: WhatsApp cannot deliver to this number; retrying will not help
 * - `not_found`: the gateway does not know the session (deleted there)
 * - `conflict`: the name is taken, or the session is already in the asked state
 * - `unavailable`: gateway down, timeout or a server error; try again later
 * - `rejected`: anything else the gateway refused
 */
export type GatewayErrorKind =
  'not_ready' | 'unreachable_recipient' | 'not_found' | 'conflict' | 'unavailable' | 'rejected';

export class GatewayError extends Error {
  constructor(
    readonly kind: GatewayErrorKind,
    message: string,
  ) {
    super(message);
  }
}

export interface WhatsappGateway {
  /** False when no gateway is configured: the feature is off. */
  readonly configured: boolean;
  createSession(name: string): Promise<GatewaySession>;
  findSessionByName(name: string): Promise<GatewaySession | null>;
  getSession(sessionId: string): Promise<GatewaySession>;
  /** Starts the WhatsApp connection. Already running is not an error. */
  startSession(sessionId: string): Promise<void>;
  /** PNG data URL of the QR on offer, or null when there is none right now. */
  qr(sessionId: string): Promise<string | null>;
  pairingCode(sessionId: string, phone: string): Promise<string>;
  /** Unlinks the device from the phone and forgets the session. Never throws. */
  removeSession(sessionId: string): Promise<void>;
  /**
   * `idempotencyKey` makes a retried send safe: the gateway sends it once. `preview` asks for a
   * tappable card for a link in the text; a gateway that cannot build one sends the plain text.
   */
  sendText(
    sessionId: string,
    phone: string,
    text: string,
    idempotencyKey: string,
    preview?: LinkPreview | null,
  ): Promise<{ messageId: string | null }>;
  /**
   * A photo with `caption` under it. Throws `rejected` when the gateway will not take the photo
   * (too big, unreadable): the caller then sends the words alone.
   */
  sendImage(
    sessionId: string,
    phone: string,
    image: { data: Buffer; mimetype: string },
    caption: string,
    idempotencyKey: string,
  ): Promise<{ messageId: string | null }>;
}
export const WHATSAPP_GATEWAY = Symbol('WHATSAPP_GATEWAY');

/** A link of the message, shown as a card with this title. */
export interface LinkPreview {
  url: string;
  title: string;
}

const TIMEOUT_MS = 20_000;
/** Uploading a photo to WhatsApp takes longer than a line of text. */
const IMAGE_TIMEOUT_MS = 45_000;
/** Starting a session launches the WhatsApp client and can take a while. */
const START_TIMEOUT_MS = 60_000;

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function toSession(body: unknown): GatewaySession {
  const b = (body ?? {}) as Record<string, unknown>;
  const id = text(b.id);
  if (!id) throw new GatewayError('unavailable', 'The WhatsApp gateway sent an unexpected answer.');
  return {
    id,
    status: (text(b.status) ?? 'created') as GatewaySessionStatus,
    phone: text(b.phone)?.replace(/\D/g, '') || null,
    lastError: text(b.lastError),
  };
}

function errorMessage(body: unknown): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.map(String).join('; ').slice(0, 300);
  return (text(message) ?? 'Request refused').slice(0, 300);
}

@Injectable()
export class OpenwaGateway implements WhatsappGateway {
  constructor(@Inject(ENV) private readonly env: Env) {}

  get configured(): boolean {
    return Boolean(this.env.OPENWA_URL && this.env.OPENWA_API_KEY);
  }

  private async call(
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    options: { body?: unknown; headers?: Record<string, string>; timeoutMs?: number } = {},
  ): Promise<{ status: number; body: unknown }> {
    if (!this.env.OPENWA_URL || !this.env.OPENWA_API_KEY) {
      throw new GatewayError('unavailable', 'WhatsApp is not set up on this platform.');
    }
    let res: Response;
    try {
      res = await fetch(`${this.env.OPENWA_URL.replace(/\/$/, '')}/api${path}`, {
        method,
        headers: {
          'X-API-Key': this.env.OPENWA_API_KEY,
          ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
          ...options.headers,
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        redirect: 'error',
        signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
      });
    } catch {
      throw new GatewayError('unavailable', 'Could not reach the WhatsApp gateway.');
    }
    const raw = await res.text().catch(() => '');
    let body: unknown = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      body = null;
    }
    return { status: res.status, body };
  }

  /** Turns a refused request into a GatewayError the callers can act on. */
  private fail(status: number, body: unknown): never {
    const message = errorMessage(body);
    if (status === 404) throw new GatewayError('not_found', message);
    if (status === 409) throw new GatewayError('not_ready', message);
    if (status === 400 && /not active|not started/i.test(message)) {
      throw new GatewayError('not_ready', message);
    }
    if (
      status === 400 &&
      /could not resolve the recipient|not registered|unregistered/i.test(message)
    ) {
      throw new GatewayError('unreachable_recipient', message);
    }
    if (status === 401 || status === 403 || status === 429 || status >= 500) {
      throw new GatewayError('unavailable', `WhatsApp gateway: ${message} (HTTP ${status})`);
    }
    throw new GatewayError('rejected', message);
  }

  async createSession(name: string): Promise<GatewaySession> {
    const { status, body } = await this.call('POST', '/sessions', { body: { name } });
    if (status === 409) throw new GatewayError('conflict', errorMessage(body));
    if (status !== 201 && status !== 200) this.fail(status, body);
    return toSession(body);
  }

  async findSessionByName(name: string): Promise<GatewaySession | null> {
    const { status, body } = await this.call('GET', '/sessions');
    if (status !== 200) this.fail(status, body);
    const match = (Array.isArray(body) ? (body as unknown[]) : []).find(
      (s) => (s as { name?: unknown } | null)?.name === name,
    );
    return match ? toSession(match) : null;
  }

  async getSession(sessionId: string): Promise<GatewaySession> {
    const { status, body } = await this.call('GET', `/sessions/${encodeURIComponent(sessionId)}`);
    if (status !== 200) this.fail(status, body);
    return toSession(body);
  }

  async startSession(sessionId: string): Promise<void> {
    const { status, body } = await this.call(
      'POST',
      `/sessions/${encodeURIComponent(sessionId)}/start`,
      { timeoutMs: START_TIMEOUT_MS },
    );
    if (status === 200 || status === 201) return;
    // "Session already started or already starting" is what we wanted anyway.
    if (status === 400 && /already/i.test(errorMessage(body))) return;
    this.fail(status, body);
  }

  async qr(sessionId: string): Promise<string | null> {
    const { status, body } = await this.call(
      'GET',
      `/sessions/${encodeURIComponent(sessionId)}/qr`,
    );
    // 400 = no QR right now (still starting, or already linked).
    if (status === 400) return null;
    if (status !== 200) this.fail(status, body);
    const qr = text((body as { qrCode?: unknown } | null)?.qrCode);
    return qr?.startsWith('data:image/') ? qr : null;
  }

  async pairingCode(sessionId: string, phone: string): Promise<string> {
    const { status, body } = await this.call(
      'POST',
      `/sessions/${encodeURIComponent(sessionId)}/pairing-code`,
      { body: { phoneNumber: phone } },
    );
    if (status !== 201 && status !== 200) this.fail(status, body);
    const code = text((body as { pairingCode?: unknown } | null)?.pairingCode);
    if (!code) throw new GatewayError('unavailable', 'The WhatsApp gateway sent no pairing code.');
    return code;
  }

  async removeSession(sessionId: string): Promise<void> {
    const path = `/sessions/${encodeURIComponent(sessionId)}`;
    // Logout unlinks the device on the phone; delete forgets the session. Both best effort:
    // the store's link row goes away either way.
    await this.call('POST', `${path}/logout`, { timeoutMs: START_TIMEOUT_MS }).catch(() => null);
    await this.call('DELETE', path).catch(() => null);
  }

  async sendText(
    sessionId: string,
    phone: string,
    message: string,
    idempotencyKey: string,
    preview?: LinkPreview | null,
  ): Promise<{ messageId: string | null }> {
    const path = `/sessions/${encodeURIComponent(sessionId)}/messages/send-text`;
    const chatId = `${phone}@c.us`;
    let { status, body } = await this.call('POST', path, {
      body: {
        chatId,
        text: message,
        ...(preview ? { customLinkPreview: { url: preview.url, title: preview.title } } : {}),
      },
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    // Only one of the gateway's engines builds preview cards (the other answers 501), and a
    // refused card must not cost the shopper the message: send the plain text instead.
    if (preview && (status === 501 || (status === 400 && /preview/i.test(errorMessage(body))))) {
      ({ status, body } = await this.call('POST', path, {
        body: { chatId, text: message },
        headers: { 'Idempotency-Key': `${idempotencyKey}:plain` },
      }));
    }
    if (status !== 201 && status !== 200) this.fail(status, body);
    return { messageId: text((body as { messageId?: unknown } | null)?.messageId) };
  }

  async sendImage(
    sessionId: string,
    phone: string,
    image: { data: Buffer; mimetype: string },
    caption: string,
    idempotencyKey: string,
  ): Promise<{ messageId: string | null }> {
    const { status, body } = await this.call(
      'POST',
      `/sessions/${encodeURIComponent(sessionId)}/messages/send-image`,
      {
        body: {
          chatId: `${phone}@c.us`,
          base64: image.data.toString('base64'),
          mimetype: image.mimetype,
          caption,
        },
        headers: { 'Idempotency-Key': idempotencyKey },
        timeoutMs: IMAGE_TIMEOUT_MS,
      },
    );
    // The photo itself was refused; that is not a reason to retry it for an hour.
    if (status === 413 || status === 415 || status === 422 || status === 501) {
      throw new GatewayError('rejected', errorMessage(body));
    }
    if (status !== 201 && status !== 200) this.fail(status, body);
    return { messageId: text((body as { messageId?: unknown } | null)?.messageId) };
  }
}
