import { type AiProvider, aiProvider } from '@repo/contracts';

/**
 * Talking to the store's own AI provider. Every provider here speaks either the OpenAI-style
 * chat completions API or Anthropic's Messages API, at a fixed host from AI_PROVIDERS (never a
 * merchant-chosen URL). The HTTP layer is injectable so tests never reach a real provider.
 */

export interface AiHttpResponse {
  status: number;
  /** Parsed JSON, or the raw text when the body was not JSON. */
  body: unknown;
}

export interface AiTransport {
  send(
    url: string,
    init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string },
    timeoutMs: number,
  ): Promise<AiHttpResponse>;
}
export const AI_TRANSPORT = Symbol('AI_TRANSPORT');

export class FetchAiTransport implements AiTransport {
  async send(
    url: string,
    init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string },
    timeoutMs: number,
  ): Promise<AiHttpResponse> {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw new AiProviderError(
        timedOut
          ? 'The AI provider took too long to answer. Try again, or pick a faster model.'
          : 'Could not reach the AI provider. Try again in a moment.',
        timedOut ? 'timeout' : 'unreachable',
      );
    }
    const text = await res.text();
    try {
      return { status: res.status, body: JSON.parse(text) as unknown };
    } catch {
      return { status: res.status, body: text };
    }
  }
}

export type AiErrorKind =
  | 'auth'
  | 'rate_limit'
  | 'model'
  | 'bad_request'
  | 'refused'
  | 'format'
  | 'timeout'
  | 'unreachable'
  | 'provider';

/** A provider failure, worded for the merchant (no key or internal detail in it). */
export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly kind: AiErrorKind,
  ) {
    super(message);
  }
}

export interface AiImage {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: Buffer;
}

export interface AiTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiRequest {
  system: string;
  /** Earlier turns of a conversation, oldest first. */
  history?: AiTurn[];
  /** The new user message. */
  prompt: string;
  images?: AiImage[];
  /** Ask for a single JSON object (JSON mode where the provider has it). */
  json?: boolean;
  maxTokens?: number;
}

const COMPLETION_TIMEOUT_MS = 120_000;
const LIST_TIMEOUT_MS = 20_000;
/** Models that cannot chat (embeddings, speech, images, moderation…). */
const NOT_CHAT =
  /embed|whisper|tts|transcri|dall-e|moderation|rerank|realtime|audio|sora|image-gen|imagen|gpt-image|guard|davinci|babbage|text-search|veo|lyria/i;

/** The provider's error message, if it gave one (shortened). */
function providerMessage(body: unknown): string {
  const pick = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
  if (typeof body === 'string') return body.slice(0, 200);
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    const error = b.error;
    const nested =
      error && typeof error === 'object' ? pick((error as Record<string, unknown>).message) : null;
    const message = nested || pick(error) || pick(b.message) || pick(b.detail);
    if (message) return message.slice(0, 200);
  }
  return '';
}

function failure(status: number, body: unknown): AiProviderError {
  const detail = providerMessage(body);
  const said = detail ? ` (${detail.replace(/\s+/g, ' ')})` : '';
  if (status === 401 || status === 403) {
    return new AiProviderError(
      `The AI provider did not accept the API key${said}. Check the key and its permissions.`,
      'auth',
    );
  }
  if (status === 429 || status === 402) {
    return new AiProviderError(
      `The AI provider is rate limiting this key or the account is out of credit${said}.`,
      'rate_limit',
    );
  }
  if (status === 404 || (status === 400 && /model/i.test(detail))) {
    return new AiProviderError(
      `The AI provider could not use this model${said}. Pick another model in Apps → AI.`,
      'model',
    );
  }
  if (status >= 400 && status < 500) {
    return new AiProviderError(`The AI provider rejected the request${said}.`, 'bad_request');
  }
  return new AiProviderError(
    `The AI provider had a problem${said}. Try again in a moment.`,
    'provider',
  );
}

/** A connected model: one provider, one key, one model. */
export class AiModelClient {
  readonly provider: AiProvider;

  constructor(
    private readonly transport: AiTransport,
    providerId: string,
    private readonly apiKey: string,
    readonly model: string,
  ) {
    const provider = aiProvider(providerId);
    if (!provider) throw new AiProviderError('This AI provider is not supported.', 'bad_request');
    this.provider = provider;
  }

  private headers(): Record<string, string> {
    return this.provider.api === 'anthropic'
      ? {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        }
      : { authorization: `Bearer ${this.apiKey}`, 'content-type': 'application/json' };
  }

  /** Chat models this key can use, suggested ones first. */
  async listModels(): Promise<string[]> {
    const url =
      this.provider.api === 'anthropic'
        ? `${this.provider.baseUrl}/models?limit=1000`
        : `${this.provider.baseUrl}/models`;
    const res = await this.transport.send(
      url,
      { method: 'GET', headers: this.headers() },
      LIST_TIMEOUT_MS,
    );
    if (res.status !== 200) throw failure(res.status, res.body);
    const body = res.body as { data?: unknown; models?: unknown } | null;
    const list = Array.isArray(body?.data)
      ? body.data
      : Array.isArray(body?.models)
        ? body.models
        : Array.isArray(body)
          ? body
          : [];
    const ids = new Set<string>();
    for (const entry of list as unknown[]) {
      const raw =
        typeof entry === 'string'
          ? entry
          : entry && typeof entry === 'object'
            ? ((entry as { id?: unknown; name?: unknown }).id ?? (entry as { name?: unknown }).name)
            : null;
      if (typeof raw !== 'string') continue;
      const id = raw.replace(/^models\//, '');
      if (!id || id.length > 120 || NOT_CHAT.test(id)) continue;
      ids.add(id);
    }
    const suggested = this.provider.suggestedModels.filter((m) => ids.has(m));
    const rest = [...ids].filter((m) => !suggested.includes(m)).sort((a, b) => a.localeCompare(b));
    return [...suggested, ...rest].slice(0, 1000);
  }

  /** One completion; returns the model's text. */
  async complete(request: AiRequest): Promise<string> {
    return this.provider.api === 'anthropic'
      ? this.completeAnthropic(request)
      : this.completeOpenAi(request, request.json ?? false);
  }

  /** One completion parsed as a JSON object. */
  async completeJson(request: Omit<AiRequest, 'json'>): Promise<unknown> {
    const text = await this.complete({ ...request, json: true });
    return parseJsonReply(text);
  }

  private async completeOpenAi(request: AiRequest, jsonMode: boolean): Promise<string> {
    const images = request.images ?? [];
    const userContent = images.length
      ? [
          { type: 'text', text: request.prompt },
          ...images.map((img) => ({
            type: 'image_url',
            image_url: { url: `data:${img.mediaType};base64,${img.data.toString('base64')}` },
          })),
        ]
      : request.prompt;
    const maxTokens = request.maxTokens ?? 4000;
    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        { role: 'system', content: request.system },
        ...(request.history ?? []).map((t) => ({ role: t.role, content: t.content })),
        { role: 'user', content: userContent },
      ],
      // OpenAI's reasoning models only take max_completion_tokens; the others take max_tokens.
      ...(this.provider.id === 'openai'
        ? { max_completion_tokens: maxTokens * 4 }
        : { max_tokens: maxTokens }),
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    };
    const res = await this.transport.send(
      `${this.provider.baseUrl}/chat/completions`,
      { method: 'POST', headers: this.headers(), body: JSON.stringify(body) },
      COMPLETION_TIMEOUT_MS,
    );
    if (res.status !== 200) {
      // Not every model has JSON mode: ask again without it (the prompt still asks for JSON).
      if (
        jsonMode &&
        res.status === 400 &&
        /response_format|json/i.test(providerMessage(res.body))
      ) {
        return this.completeOpenAi(request, false);
      }
      if (
        images.length &&
        res.status === 400 &&
        /image|vision|multimodal/i.test(providerMessage(res.body))
      ) {
        throw new AiProviderError(
          'This model cannot read images. Remove the images, or pick a model that can (for example GPT, Claude or Gemini).',
          'model',
        );
      }
      throw failure(res.status, res.body);
    }
    const choice = (
      res.body as {
        choices?: { message?: { content?: unknown; refusal?: unknown }; finish_reason?: string }[];
      }
    )?.choices?.[0];
    const content = choice?.message?.content;
    const text =
      typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content
              .map((part: unknown) =>
                part &&
                typeof part === 'object' &&
                typeof (part as { text?: unknown }).text === 'string'
                  ? (part as { text: string }).text
                  : '',
              )
              .join('')
          : '';
    if (!text.trim()) {
      if (typeof choice?.message?.refusal === 'string') {
        throw new AiProviderError('The model declined this request.', 'refused');
      }
      throw new AiProviderError(
        choice?.finish_reason === 'length'
          ? 'The model ran out of room before answering. Try a shorter request or another model.'
          : 'The model returned an empty answer. Try again or pick another model.',
        'format',
      );
    }
    return text;
  }

  private async completeAnthropic(request: AiRequest): Promise<string> {
    const images = request.images ?? [];
    const body = {
      model: this.model,
      max_tokens: request.maxTokens ?? 4000,
      system: request.json
        ? `${request.system}\n\nAnswer with one JSON object only, no prose around it.`
        : request.system,
      messages: [
        ...(request.history ?? []).map((t) => ({ role: t.role, content: t.content })),
        {
          role: 'user',
          content: [
            ...images.map((img) => ({
              type: 'image',
              source: {
                type: 'base64',
                media_type: img.mediaType,
                data: img.data.toString('base64'),
              },
            })),
            { type: 'text', text: request.prompt },
          ],
        },
      ],
    };
    const res = await this.transport.send(
      `${this.provider.baseUrl}/messages`,
      { method: 'POST', headers: this.headers(), body: JSON.stringify(body) },
      COMPLETION_TIMEOUT_MS,
    );
    if (res.status !== 200) throw failure(res.status, res.body);
    const reply = res.body as { content?: { type: string; text?: string }[]; stop_reason?: string };
    if (reply.stop_reason === 'refusal') {
      throw new AiProviderError('The model declined this request.', 'refused');
    }
    const text = (reply.content ?? [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text ?? '')
      .join('');
    if (!text.trim()) {
      throw new AiProviderError(
        reply.stop_reason === 'max_tokens'
          ? 'The model ran out of room before answering. Try a shorter request.'
          : 'The model returned an empty answer. Try again.',
        'format',
      );
    }
    return text;
  }
}

/** The JSON object in a model's reply (tolerates code fences and prose around it). */
export function parseJsonReply(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)?.[1];
  const candidate = fenced ?? text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(candidate.slice(start, end + 1)) as unknown;
    } catch {
      // fall through
    }
  }
  throw new AiProviderError(
    'The model did not answer in the expected format. Try again, or pick a stronger model.',
    'format',
  );
}
