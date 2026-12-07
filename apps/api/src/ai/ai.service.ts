import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  type AiConnection,
  type AiStatus,
  AI_MAX_IMAGE_BYTES,
  AI_MAX_IMAGES,
  aiProvider,
  parseStoreApps,
  type StoreApps,
} from '@repo/contracts';
import { z } from 'zod';
import sharp from 'sharp';
import { AuditService } from '../audit/audit.service.js';
import { decryptSecret, encryptSecret } from '../common/crypto.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { ENV, type Env, decryptionKeys } from '../config/env.js';
import { TenantDb } from '../database/database.module.js';
import { StoreResolver } from '../storefront/store-resolver.js';
import {
  AI_TRANSPORT,
  type AiImage,
  AiModelClient,
  AiProviderError,
  type AiTransport,
} from './ai-client.js';

/** Turns a provider failure into the HTTP error the admin shows. */
export function aiHttpError(error: unknown): never {
  if (!(error instanceof AiProviderError)) throw error;
  switch (error.kind) {
    case 'timeout':
      throw new GatewayTimeoutException(error.message);
    case 'unreachable':
    case 'provider':
      throw new BadGatewayException(error.message);
    case 'rate_limit':
      throw new HttpException(error.message, HttpStatus.TOO_MANY_REQUESTS);
    case 'refused':
    case 'format':
      throw new UnprocessableEntityException(error.message);
    default:
      throw new BadRequestException(error.message);
  }
}

/** Runs a provider call, mapping its failures to HTTP errors. */
export async function callAi<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    return aiHttpError(error);
  }
}

const keyHint = (key: string) => `…${key.slice(-4)}`;

/**
 * Reference images for a prompt: decoded and re-encoded (never passed through as uploaded),
 * at most 1568 px on the long side, which is all vision models use.
 */
export async function promptImages(files: Express.Multer.File[] | undefined): Promise<AiImage[]> {
  const list = files ?? [];
  if (list.length > AI_MAX_IMAGES) {
    throw new BadRequestException(`Attach at most ${AI_MAX_IMAGES} images.`);
  }
  const out: AiImage[] = [];
  for (const file of list) {
    if (file.size > AI_MAX_IMAGE_BYTES) {
      throw new BadRequestException('Each image must be 5 MB or smaller.');
    }
    try {
      const data = await sharp(file.buffer, { limitInputPixels: 50_000_000, failOn: 'error' })
        .rotate()
        .resize({ width: 1568, height: 1568, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer();
      out.push({ mediaType: 'image/jpeg', data });
    } catch {
      throw new BadRequestException('One of the images could not be read. Use JPEG, PNG or WebP.');
    }
  }
  return out;
}

/** Parses the `payload` JSON field of a multipart AI request (or a plain JSON body). */
export function aiPayload<S extends z.ZodType>(schema: S, body: unknown): z.output<S> {
  let raw = body;
  if (
    body &&
    typeof body === 'object' &&
    typeof (body as { payload?: unknown }).payload === 'string'
  ) {
    try {
      raw = JSON.parse((body as { payload: string }).payload) as unknown;
    } catch {
      throw new BadRequestException('The request payload is not valid JSON.');
    }
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new BadRequestException({
      message: 'Validation failed',
      errors: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return parsed.data;
}

/** The store's own AI connection (bring your own key) and the AI apps that use it. */
@Injectable()
export class AiService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly resolver: StoreResolver,
    @Inject(ENV) private readonly env: Env,
    @Inject(AI_TRANSPORT) private readonly transport: AiTransport,
  ) {}

  private async row(storeId: string) {
    return this.tenantDb.run(storeId, (tx) =>
      tx.storeAiConnection.findUnique({ where: { storeId } }),
    );
  }

  private toConnection(row: {
    provider: string;
    model: string;
    keyHint: string;
    verifiedAt: Date;
  }): AiConnection {
    return {
      provider: row.provider as AiConnection['provider'],
      model: row.model,
      keyHint: row.keyHint,
      verifiedAt: row.verifiedAt.toISOString(),
    };
  }

  async status(storeId: string): Promise<AiStatus> {
    const [row, apps] = await Promise.all([this.row(storeId), this.apps(storeId)]);
    return {
      connection: row ? this.toConnection(row) : null,
      design: Boolean(row) && apps.aiDesign.enabled,
      insights: Boolean(row) && apps.aiInsights.enabled,
      productTools: Boolean(row) && apps.aiInsights.enabled && apps.aiInsights.productTools,
    };
  }

  private async apps(storeId: string): Promise<StoreApps> {
    const store = await this.tenantDb.run(storeId, (tx) =>
      tx.store.findUniqueOrThrow({ where: { id: storeId }, select: { apps: true } }),
    );
    return parseStoreApps(store.apps);
  }

  /** The models a key can use. Without a key, the saved key is used (same provider only). */
  async models(storeId: string, provider: string, apiKey?: string): Promise<string[]> {
    let key = apiKey;
    if (!key) {
      const row = await this.row(storeId);
      if (!row || row.provider !== provider) {
        throw new BadRequestException('Paste the API key for this provider first.');
      }
      key = decryptSecret(decryptionKeys(this.env), row.apiKeyEnc);
    }
    const client = new AiModelClient(this.transport, provider, key, 'list');
    return callAi(() => client.listModels());
  }

  /**
   * Connects (or changes) the store's model. The key is checked with the provider first (it
   * must list models), and the model must be one the key can use when the provider lists it.
   */
  async connect(
    storeId: string,
    input: { provider: string; apiKey?: string; model: string },
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<AiConnection> {
    const provider = aiProvider(input.provider);
    if (!provider) throw new BadRequestException('Unknown AI provider.');
    const existing = await this.row(storeId);
    let key = input.apiKey;
    if (!key) {
      if (!existing || existing.provider !== input.provider) {
        throw new BadRequestException('Paste the API key for this provider.');
      }
      key = decryptSecret(decryptionKeys(this.env), existing.apiKeyEnc);
    }
    const client = new AiModelClient(this.transport, provider.id, key, input.model);
    const models = await callAi(() => client.listModels());
    if (models.length > 0 && !models.includes(input.model)) {
      throw new BadRequestException(
        `This key cannot use “${input.model}”. Pick one of the models listed for it.`,
      );
    }
    const data = {
      provider: provider.id,
      model: input.model,
      apiKeyEnc: encryptSecret(this.env.APP_ENCRYPTION_KEY, key),
      keyHint: keyHint(key),
      verifiedAt: new Date(),
    };
    const row = await this.tenantDb.run(storeId, async (tx) => {
      const saved = await tx.storeAiConnection.upsert({
        where: { storeId },
        create: { storeId, ...data },
        update: data,
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: existing ? 'ai.connection_updated' : 'ai.connected',
        entityType: 'ai_connection',
        entityId: saved.id,
        // Never the key: provider, model and whether the key changed.
        data: { provider: provider.id, model: input.model, keyChanged: Boolean(input.apiKey) },
        meta,
      });
      return saved;
    });
    return this.toConnection(row);
  }

  /** Removes the key and turns the AI apps off (they cannot run without it). */
  async disconnect(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const row = await tx.storeAiConnection.findUnique({ where: { storeId } });
      if (!row) return;
      await tx.storeAiConnection.delete({ where: { storeId } });
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { apps: true },
      });
      const apps = parseStoreApps(store.apps);
      await tx.store.update({
        where: { id: storeId },
        data: {
          apps: {
            ...apps,
            aiDesign: { ...apps.aiDesign, enabled: false },
            aiInsights: { ...apps.aiInsights, enabled: false },
          },
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'ai.disconnected',
        entityType: 'ai_connection',
        entityId: row.id,
        data: { provider: row.provider },
        meta,
      });
    });
    this.resolver.invalidate();
  }

  async storeName(storeId: string): Promise<string> {
    const store = await this.tenantDb.run(storeId, (tx) =>
      tx.store.findUniqueOrThrow({ where: { id: storeId }, select: { name: true } }),
    );
    return store.name;
  }

  /** The store's model, or null when none is connected. */
  async clientOrNull(storeId: string): Promise<AiModelClient | null> {
    const row = await this.row(storeId);
    if (!row) return null;
    return new AiModelClient(
      this.transport,
      row.provider,
      decryptSecret(decryptionKeys(this.env), row.apiKeyEnc),
      row.model,
    );
  }

  /**
   * The model for an AI app, refusing (409) when the app is off or no model is connected, so
   * staff learn what to turn on.
   */
  async clientFor(
    storeId: string,
    app: 'aiDesign' | 'aiInsights' | 'productTools',
  ): Promise<AiModelClient> {
    const apps = await this.apps(storeId);
    const name = app === 'aiDesign' ? 'AI design' : 'AI insights';
    if (!apps[app === 'aiDesign' ? 'aiDesign' : 'aiInsights'].enabled) {
      throw new ConflictException(`Turn on the ${name} app in Apps first.`);
    }
    if (app === 'productTools' && !apps.aiInsights.productTools) {
      throw new ConflictException('Turn on AI tools in the product editor in Apps → AI insights.');
    }
    const client = await this.clientOrNull(storeId);
    if (!client) {
      throw new ConflictException(`Connect your AI model in Apps → ${name} first.`);
    }
    return client;
  }
}
