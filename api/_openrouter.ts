export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_OPENROUTER_MODEL = 'google/gemini-4-argon';

export type OpenRouterErrorCategory =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'INSUFFICIENT_CREDITS'
  | 'UNAVAILABLE_MODEL'
  | 'RATE_LIMIT_EXCEEDED'
  | 'REQUEST_TIMEOUT'
  | 'NETWORK_ERROR'
  | 'OPENROUTER_SERVER_ERROR'
  | 'UNEXPECTED_RESPONSE'
  | 'API_ERROR';

export interface ClassifiedOpenRouterError {
  errorCategory: OpenRouterErrorCategory;
  httpStatus: number;
  apiKeyValid: boolean | null;
  reachable: boolean;
  message: string;
}

export class OpenRouterHttpError extends Error {
  status: number;
  providerMessage: string;

  constructor(status: number, providerMessage: string) {
    super(providerMessage);
    this.name = 'OpenRouterHttpError';
    this.status = status;
    this.providerMessage = providerMessage;
  }
}

export function getOpenRouterApiKey(): string | undefined {
  const key = process.env.OPENROUTER_API_KEY;
  return typeof key === 'string' && key.trim() ? key.trim() : undefined;
}

export function getConfiguredOpenRouterModel(): string {
  const model = process.env.OPENROUTER_MODEL;
  return typeof model === 'string' && model.trim() ? model.trim() : DEFAULT_OPENROUTER_MODEL;
}

export function sanitizeSecret(text: string, apiKey?: string): string {
  let clean = text;
  if (apiKey) {
    clean = clean.split(apiKey).join('[REDACTED]');
  }
  // Redact any OpenRouter-style sk-or-... tokens if echoed in error strings
  clean = clean.replace(/sk-or-[a-zA-Z0-9_-]{8,}/g, '[REDACTED]');
  return clean;
}

export function extractOpenRouterErrorMessage(payload: unknown, fallbackStatus: number): string {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const errObj = obj.error;
    if (errObj && typeof errObj === 'object') {
      const errRec = errObj as Record<string, unknown>;
      const metadata = errRec.metadata;
      if (metadata && typeof metadata === 'object') {
        const raw = (metadata as Record<string, unknown>).raw;
        if (typeof raw === 'string' && raw.trim()) {
          return raw.trim();
        }
      }
      if (typeof errRec.message === 'string' && errRec.message.trim()) {
        return errRec.message.trim();
      }
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
  }
  return `OpenRouter API returned HTTP ${fallbackStatus}.`;
}

export function extractMessageText(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';

  const first = choices[0] as { message?: { content?: unknown } };
  const content = first?.message?.content;

  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string') {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('');
  }

  return '';
}

export function extractReturnedModel(data: unknown, fallbackModel: string): string {
  if (data && typeof data === 'object') {
    const m = (data as { model?: unknown }).model;
    if (typeof m === 'string' && m.trim()) {
      return m.trim();
    }
  }
  return fallbackModel;
}

export function classifyOpenRouterError(params: {
  err: unknown;
  model: string;
  timeoutMs: number;
  apiKey?: string;
}): ClassifiedOpenRouterError {
  const { err, model, timeoutMs, apiKey } = params;

  const isAbort =
    (err instanceof Error && (err.name === 'AbortError' || err.message.includes('REQUEST_TIMEOUT'))) ||
    String(err).includes('REQUEST_TIMEOUT');

  if (isAbort) {
    return {
      errorCategory: 'REQUEST_TIMEOUT',
      httpStatus: 504,
      apiKeyValid: null,
      reachable: false,
      message: `Request to OpenRouter (${model}) timed out after ${Math.round(timeoutMs / 1000)} seconds.`
    };
  }

  const httpStatus = err instanceof OpenRouterHttpError ? err.status : undefined;
  const rawMessage =
    err instanceof OpenRouterHttpError
      ? err.providerMessage
      : err instanceof Error
      ? err.message
      : String(err);
  const safeMsg = sanitizeSecret(rawMessage, apiKey);
  const lower = safeMsg.toLowerCase();

  // Network / DNS / Socket failure before reaching OpenRouter
  if (
    httpStatus === undefined &&
    (lower.includes('fetch failed') ||
      lower.includes('enotfound') ||
      lower.includes('econnrefused') ||
      lower.includes('econnreset') ||
      lower.includes('eai_again') ||
      lower.includes('etimedout') ||
      lower.includes('network') ||
      lower.includes('socket hang up'))
  ) {
    return {
      errorCategory: 'NETWORK_ERROR',
      httpStatus: 502,
      apiKeyValid: null,
      reachable: false,
      message: 'Network error while connecting to OpenRouter API (openrouter.ai).'
    };
  }

  const isPerMinuteRateQuota =
    lower.includes('per minute') ||
    lower.includes('per-minute') ||
    lower.includes('requests per min') ||
    lower.includes('tokens per min') ||
    lower.includes('rpm') ||
    lower.includes('tpm');

  // Insufficient credits / account usage quota exhaustion (402 or credit/quota limit exhaustion)
  if (
    httpStatus === 402 ||
    lower.includes('insufficient credits') ||
    lower.includes('more credits') ||
    lower.includes('can only afford') ||
    lower.includes('payment required') ||
    lower.includes('out of credits') ||
    lower.includes('credit limit') ||
    lower.includes('credits exhausted') ||
    lower.includes('credits used up') ||
    lower.includes('spend limit') ||
    lower.includes('spending limit') ||
    lower.includes('key limit exceeded') ||
    lower.includes('key usage limit') ||
    lower.includes('usage limit') ||
    lower.includes('insufficient_quota') ||
    lower.includes('exceeded your current quota') ||
    lower.includes('billing hard limit') ||
    lower.includes('api expired') ||
    (!isPerMinuteRateQuota && (lower.includes('quota exceeded') || lower.includes('quota exhausted')))
  ) {
    return {
      errorCategory: 'INSUFFICIENT_CREDITS',
      httpStatus: httpStatus || 402,
      apiKeyValid: true,
      reachable: true,
      message: `Insufficient OpenRouter credits to run ${model}. ${safeMsg}`
    };
  }

  // Invalid / missing auth credentials (401 / 403)
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    lower.includes('invalid api key') ||
    lower.includes('user not found') ||
    lower.includes('no auth credentials') ||
    lower.includes('unauthorized')
  ) {
    return {
      errorCategory: 'INVALID_API_KEY',
      httpStatus: httpStatus || 401,
      apiKeyValid: false,
      reachable: true,
      message: 'OpenRouter rejected OPENROUTER_API_KEY as invalid or unauthorized. Please verify the key in your environment variables.'
    };
  }

  // Unavailable or unknown model (404 or provider/model availability message)
  if (
    httpStatus === 404 ||
    lower.includes('no endpoints found') ||
    lower.includes('not a valid model') ||
    lower.includes('model not found') ||
    lower.includes('does not exist') ||
    lower.includes('unavailable model') ||
    lower.includes('model is currently unavailable')
  ) {
    return {
      errorCategory: 'UNAVAILABLE_MODEL',
      httpStatus: httpStatus || 404,
      apiKeyValid: true,
      reachable: true,
      message: `The requested OpenRouter model "${model}" is unavailable or not found. ${safeMsg}`
    };
  }

  // Temporary rate limit / requests-per-minute throttle (429)
  if (
    httpStatus === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('quota')
  ) {
    return {
      errorCategory: 'RATE_LIMIT_EXCEEDED',
      httpStatus: 429,
      apiKeyValid: true,
      reachable: true,
      message: `OpenRouter rate limit exceeded for ${model}. Please wait a moment and try again.`
    };
  }

  // Upstream / OpenRouter server errors (5xx)
  if (httpStatus !== undefined && httpStatus >= 500) {
    return {
      errorCategory: 'OPENROUTER_SERVER_ERROR',
      httpStatus,
      apiKeyValid: true,
      reachable: true,
      message: `OpenRouter or the upstream provider returned a server error (HTTP ${httpStatus}) for ${model}. ${safeMsg}`
    };
  }

  return {
    errorCategory: 'API_ERROR',
    httpStatus: httpStatus || 500,
    apiKeyValid: null,
    reachable: httpStatus !== undefined,
    message: safeMsg || `OpenRouter API error occurred for ${model}.`
  };
}

export async function callOpenRouterChat(params: {
  apiKey: string;
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: unknown }>;
  timeoutMs: number;
  maxTokens?: number;
  temperature?: number;
}): Promise<{
  text: string;
  returnedModel: string;
  raw: unknown;
}> {
  const { apiKey, model, messages, timeoutMs, maxTokens, temperature } = params;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const requestBody: Record<string, unknown> = {
      model,
      messages
    };
    if (typeof maxTokens === 'number') {
      requestBody.max_tokens = maxTokens;
    }
    if (typeof temperature === 'number') {
      requestBody.temperature = temperature;
    }

    const referer =
      typeof process.env.APP_URL === 'string' && process.env.APP_URL.trim()
        ? process.env.APP_URL.trim()
        : 'https://sinhala-ocr.vercel.app';

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-Title': 'Sinhala Handwriting-to-Word OCR'
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    const rawText = await response.text();
    let parsed: unknown = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { message: rawText };
      }
    }

    if (!response.ok) {
      const errMsg = extractOpenRouterErrorMessage(parsed, response.status);
      throw new OpenRouterHttpError(response.status, errMsg);
    }

    // Some OpenRouter responses return HTTP 200 with an embedded error object
    if (parsed && typeof parsed === 'object' && 'error' in parsed && (parsed as { error?: unknown }).error) {
      const embedded = (parsed as { error: { code?: number; message?: string } }).error;
      const code = typeof embedded?.code === 'number' ? embedded.code : 502;
      throw new OpenRouterHttpError(code, extractOpenRouterErrorMessage(parsed, code));
    }

    const text = extractMessageText(parsed);
    const returnedModel = extractReturnedModel(parsed, model);

    return {
      text,
      returnedModel,
      raw: parsed
    };
  } finally {
    clearTimeout(timer);
  }
}
