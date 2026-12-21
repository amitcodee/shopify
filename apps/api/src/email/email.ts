import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

export interface EmailAttachment {
  filename: string;
  contentType: string;
  /** File content, base64-encoded (the outbox stores messages as JSON). */
  base64: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
  /** Where replies go (e.g. the store's contact address); the sender's default otherwise. */
  replyTo?: string;
  /** Display name for the From header (e.g. the store's name); the address stays the platform's. */
  fromName?: string;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
  /** Marketing mail: Postmark requires it on its broadcast stream. */
  bulk?: boolean;
}

/** A display name safe for a From header: no line breaks, quotes or angle brackets. */
export function cleanDisplayName(name: string | undefined): string | undefined {
  const clean = name
    ?.replace(/[\r\n"<>\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return clean || undefined;
}

/** The bare address of a From value like `MakeeShop <support@example.com>`. */
export function fromAddress(from: string): string {
  const match = /<([^>]+)>/.exec(from);
  return (match ? match[1]! : from).trim();
}

/** A plain email address (used to drop invalid Reply-To values). */
function isAddress(value: string | undefined): value is string {
  return Boolean(value && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value));
}

/** The From header for a message: the store's name in front of the platform's address. */
function fromFor(defaultFrom: string, message: EmailMessage): string {
  const name = cleanDisplayName(message.fromName);
  return name ? `"${name}" <${fromAddress(defaultFrom)}>` : defaultFrom;
}

/** Port for sending email; swap the adapter (SMTP, SES, Postmark…) by configuration. */
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/**
 * Development adapter: never sends real email. Writes each message as JSON into
 * `<STORAGE_DIR>/mailbox` and logs a one-line summary.
 */
/** `priya@example.com` → `p***@example.com`. */
export function maskEmail(address: string): string {
  const at = address.lastIndexOf('@');
  return at > 0 ? `${address[0]}***${address.slice(at)}` : '***';
}

export class DevMailboxSender implements EmailSender {
  private readonly logger = new Logger('DevMailbox');

  constructor(
    private readonly dir: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const file = join(
      this.dir,
      `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}.json`,
    );
    await writeFile(file, JSON.stringify({ from: this.from, ...message }, null, 2));
    // Audit OBS-04: no full addresses in logs (the saved file has them for local testing).
    this.logger.log(`to=${maskEmail(message.to)} subject="${message.subject}" saved=${file}`);
  }
}

/**
 * Production adapter for Postmark's HTTP API (no SDK needed). Any transactional provider with a
 * JSON API fits the same shape; a non-2xx answer throws so the outbox retries with backoff.
 */
export class PostmarkEmailSender implements EmailSender {
  constructor(
    private readonly serverToken: string,
    private readonly from: string,
    private readonly endpoint = 'https://api.postmarkapp.com/email',
  ) {}

  async send(message: EmailMessage): Promise<void> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Postmark-Server-Token': this.serverToken,
      },
      body: JSON.stringify({
        From: fromFor(this.from, message),
        To: message.to,
        ...(isAddress(message.replyTo) ? { ReplyTo: message.replyTo } : {}),
        Subject: message.subject,
        TextBody: message.text,
        HtmlBody: message.html,
        Attachments: message.attachments?.map((a) => ({
          Name: a.filename,
          Content: a.base64,
          ContentType: a.contentType,
        })),
        Headers:
          message.headers &&
          Object.entries(message.headers).map(([Name, Value]) => ({ Name, Value })),
        MessageStream: message.bulk ? 'broadcast' : 'outbound',
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      throw new Error(`Postmark responded ${response.status}: ${detail}`);
    }
  }
}

export interface SmtpOptions {
  host: string;
  port: number;
  /** TLS from the first byte; defaults to true on port 465, STARTTLS otherwise. */
  secure?: boolean;
  user: string;
  password: string;
}

/**
 * SMTP adapter (Hostinger, Zoho, Google Workspace, SES SMTP…). One pooled connection is reused;
 * a failure throws so the outbox retries with backoff. Most mail hosts only accept a From address
 * the login owns, so EMAIL_FROM should be that mailbox.
 */
export class SmtpEmailSender implements EmailSender {
  private readonly transport: Transporter;

  constructor(
    options: SmtpOptions,
    private readonly from: string,
    private readonly replyTo?: string,
  ) {
    const secure = options.secure ?? options.port === 465;
    this.transport = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure,
      requireTLS: !secure,
      auth: { user: options.user, pass: options.password },
      pool: true,
      maxConnections: 2,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail({
      from: fromFor(this.from, message),
      to: message.to,
      replyTo: isAddress(message.replyTo) ? message.replyTo : this.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
      headers: message.headers,
      attachments: message.attachments?.map((a) => ({
        filename: a.filename,
        content: a.base64,
        encoding: 'base64',
        contentType: a.contentType,
      })),
    });
  }
}

/** Test adapter: keeps messages in memory. */
export class MemoryEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];

  send(message: EmailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}
