import { z } from 'zod';

/**
 * Bring-your-own AI: a store connects its own account at an AI provider (its key, its bill) and
 * picks a model. The AI design and AI insights apps then run on that model.
 *
 * Only providers at fixed, well-known API hosts are offered (no custom base URL), so the API
 * never sends requests to an address a merchant chose. OpenRouter covers hundreds of other
 * models through one key.
 */
export const AI_PROVIDER_IDS = [
  'openai',
  'anthropic',
  'gemini',
  'groq',
  'mistral',
  'deepseek',
  'xai',
  'openrouter',
  'together',
  'fireworks',
  'cerebras',
] as const;
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];

export interface AiProvider {
  id: AiProviderId;
  /** Name merchants know it by. */
  name: string;
  company: string;
  /** API style: OpenAI-compatible chat completions, or Anthropic's Messages API. */
  api: 'openai' | 'anthropic';
  baseUrl: string;
  /** Where the merchant creates a key. */
  keyUrl: string;
  keyPlaceholder: string;
  /** Shown first in the model picker; the live list comes from the provider. */
  suggestedModels: string[];
  note: string;
}

export const AI_PROVIDERS: readonly AiProvider[] = [
  {
    id: 'openai',
    name: 'ChatGPT',
    company: 'OpenAI',
    api: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-…',
    suggestedModels: ['gpt-5-mini', 'gpt-5', 'gpt-4.1-mini', 'gpt-4o-mini'],
    note: 'Strong writing and image understanding.',
  },
  {
    id: 'anthropic',
    name: 'Claude',
    company: 'Anthropic',
    api: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-…',
    suggestedModels: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'],
    note: 'Careful writing, design sense and image understanding.',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    company: 'Google',
    api: 'openai',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    keyPlaceholder: 'AIza…',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    note: 'Has a free tier; reads images.',
  },
  {
    id: 'groq',
    name: 'Groq',
    company: 'Groq',
    api: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    keyUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_…',
    suggestedModels: ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b'],
    note: 'Very fast open models (Llama, GPT-OSS); free tier.',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    company: 'Mistral AI',
    api: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    keyUrl: 'https://console.mistral.ai/api-keys',
    keyPlaceholder: 'Your Mistral key',
    suggestedModels: ['mistral-large-latest', 'mistral-small-latest'],
    note: 'European models, good in many languages.',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    company: 'DeepSeek',
    api: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyPlaceholder: 'sk-…',
    suggestedModels: ['deepseek-chat'],
    note: 'Low cost. Text only (no images).',
  },
  {
    id: 'xai',
    name: 'Grok',
    company: 'xAI',
    api: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    keyUrl: 'https://console.x.ai',
    keyPlaceholder: 'xai-…',
    suggestedModels: ['grok-4', 'grok-3-mini'],
    note: 'xAI’s Grok models.',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    company: 'OpenRouter',
    api: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-…',
    suggestedModels: [
      'openai/gpt-5-mini',
      'anthropic/claude-sonnet-5.5',
      'google/gemini-2.5-flash',
    ],
    note: 'One key for hundreds of models from every major lab.',
  },
  {
    id: 'together',
    name: 'Together AI',
    company: 'Together',
    api: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    keyUrl: 'https://api.together.ai/settings/api-keys',
    keyPlaceholder: 'Your Together key',
    suggestedModels: ['meta-llama/Llama-3.3-70B-Instruct-Turbo'],
    note: 'Open models (Llama, Qwen, DeepSeek) in the cloud.',
  },
  {
    id: 'fireworks',
    name: 'Fireworks AI',
    company: 'Fireworks',
    api: 'openai',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    keyUrl: 'https://fireworks.ai/account/api-keys',
    keyPlaceholder: 'fw_…',
    suggestedModels: ['accounts/fireworks/models/llama-v3p3-70b-instruct'],
    note: 'Fast hosting of open models.',
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    company: 'Cerebras',
    api: 'openai',
    baseUrl: 'https://api.cerebras.ai/v1',
    keyUrl: 'https://cloud.cerebras.ai',
    keyPlaceholder: 'csk-…',
    suggestedModels: ['llama-3.3-70b'],
    note: 'Extremely fast open models.',
  },
];

export function aiProvider(id: string): AiProvider | undefined {
  return AI_PROVIDERS.find((p) => p.id === id);
}

const providerId = z.enum(AI_PROVIDER_IDS);
/** Model ids as providers write them (e.g. `gpt-5-mini`, `meta-llama/Llama-3.3-70B`). */
export const aiModelId = z
  .string()
  .trim()
  .min(1, 'Pick a model')
  .max(120)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:/@-]*$/, 'That is not a model name');
const apiKey = z
  .string()
  .trim()
  .min(8, 'Paste the whole API key')
  .max(400)
  .regex(/^[\x21-\x7e]+$/, 'An API key has no spaces');

/** PUT /admin/stores/:id/ai: connect (or change) the store's model. Omit the key to keep it. */
export const aiConnectionInputSchema = z.strictObject({
  provider: providerId,
  apiKey: apiKey.optional(),
  model: aiModelId,
});
export type AiConnectionInput = z.input<typeof aiConnectionInputSchema>;

/** The connection as shown to staff: the key itself never leaves the API. */
export const aiConnectionSchema = z.object({
  provider: providerId,
  model: z.string(),
  /** Last characters of the key, e.g. "…a1B2". */
  keyHint: z.string(),
  verifiedAt: z.string(),
});
export type AiConnection = z.infer<typeof aiConnectionSchema>;

/** POST /admin/stores/:id/ai/models: models the key can use (key omitted = the saved one). */
export const aiModelsInputSchema = z.strictObject({
  provider: providerId,
  apiKey: apiKey.optional(),
});
export const aiModelsSchema = z.object({ models: z.array(z.string()) });
export type AiModels = z.infer<typeof aiModelsSchema>;

/** Images sent with a prompt (multipart field `images`). */
export const AI_MAX_IMAGES = 3;
export const AI_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const linkInput = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === '' || /^https?:\/\/[^\s]+$/i.test(v), 'Paste a full http(s):// link')
  .default('');

// ── Product assistant ─────────────────────────────────────────────────────────

export const AI_PRODUCT_ACTIONS = ['write', 'grammar', 'seo', 'tags', 'fromLink'] as const;
export type AiProductAction = (typeof AI_PRODUCT_ACTIONS)[number];

/** POST /admin/stores/:id/ai/product (multipart `payload` JSON + optional `images`). */
export const aiProductInputSchema = z.strictObject({
  action: z.enum(AI_PRODUCT_ACTIONS),
  product: z.strictObject({
    title: z.string().max(200).default(''),
    description: z.string().max(20_000).default(''),
    productType: z.string().max(120).default(''),
    vendor: z.string().max(120).default(''),
    tags: z.array(z.string().max(60)).max(50).default([]),
    seoTitle: z.string().max(200).default(''),
    seoDescription: z.string().max(400).default(''),
  }),
  /** What the merchant wants: tone, key facts, language… */
  notes: z.string().trim().max(1500).default(''),
  /** fromLink: the page to read (a supplier or the merchant's own listing). */
  url: linkInput,
});
export type AiProductInput = z.input<typeof aiProductInputSchema>;

/** Suggested values (null = no suggestion); staff review them before anything is saved. */
export const aiProductSuggestionSchema = z.object({
  title: z.string().nullable(),
  description: z.string().nullable(),
  productType: z.string().nullable(),
  vendor: z.string().nullable(),
  tags: z.array(z.string()).nullable(),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  /** Price seen on the linked page, in minor units of the store currency, if it matched. */
  price: z.number().int().nullable(),
  /** Product photos found on the linked page, with a small preview (data: URL) when it loaded. */
  images: z.array(z.object({ url: z.string(), thumbnail: z.string().nullable() })),
  /** What the assistant did or found (grammar fixes, summary of the page…). */
  notes: z.string(),
});
export type AiProductSuggestion = z.infer<typeof aiProductSuggestionSchema>;

// ── Insights chat ─────────────────────────────────────────────────────────────

export const aiChatMessageSchema = z.strictObject({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(6000),
});
export type AiChatMessage = z.infer<typeof aiChatMessageSchema>;

/** POST /admin/stores/:id/ai/insights: the conversation so far, newest last (a question). */
export const aiInsightsInputSchema = z.strictObject({
  messages: z
    .array(aiChatMessageSchema)
    .min(1)
    .max(24)
    .refine((m) => m.at(-1)?.role === 'user', 'The last message must be a question'),
  /** Sales period the assistant looks at. */
  days: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(365)]).default(30),
});
export type AiInsightsInput = z.input<typeof aiInsightsInputSchema>;

export const aiInsightsReplySchema = z.object({
  reply: z.string(),
  /** Follow-up questions the merchant might ask next. */
  suggestions: z.array(z.string()),
});
export type AiInsightsReply = z.infer<typeof aiInsightsReplySchema>;

/** GET /admin/stores/:id/ai: the connection and which AI apps can run. */
export const aiStatusSchema = z.object({
  connection: aiConnectionSchema.nullable(),
  design: z.boolean(),
  insights: z.boolean(),
  /** AI tools show in the product editor. */
  productTools: z.boolean(),
});
export type AiStatus = z.infer<typeof aiStatusSchema>;
