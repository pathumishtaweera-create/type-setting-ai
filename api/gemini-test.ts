import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

const TEST_MODEL = 'gemini-3.1-flash-lite';
const EXPECTED_TOKEN = 'GEMINI_CONNECTION_SUCCESS';
const REQUEST_TIMEOUT_MS = 15000;

function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const anyErr = err as Record<string, unknown>;
  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.statusCode === 'number') return anyErr.statusCode;

  const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
  const jsonCodeMatch = msg.match(/"code"\s*:\s*(\d{3})/);
  if (jsonCodeMatch) return parseInt(jsonCodeMatch[1], 10);

  const statusMatch = msg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  if (statusMatch) return parseInt(statusMatch[1], 10);

  return undefined;
}

function sanitizeMessage(msg: string, apiKey: string): string {
  if (!apiKey) return msg;
  return msg.split(apiKey).join('[REDACTED]');
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({
      success: false,
      apiKeyConfigured: !!process.env.GEMINI_API_KEY,
      googleApiReachable: false,
      errorCategory: 'METHOD_NOT_ALLOWED',
      model: TEST_MODEL,
      message: 'Method not allowed. Use GET.'
    });
  }

  const startedAt = Date.now();
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    return res.status(503).json({
      success: false,
      apiKeyConfigured: false,
      apiKeyValid: false,
      googleApiReachable: false,
      httpStatus: 503,
      errorCategory: 'MISSING_API_KEY',
      model: TEST_MODEL,
      message: 'GEMINI_API_KEY is not configured on the server.',
      durationMs: Date.now() - startedAt
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('REQUEST_TIMEOUT')), REQUEST_TIMEOUT_MS)
    );

    const response = await Promise.race([
      ai.models.generateContent({
        model: TEST_MODEL,
        contents: `Reply with the exact string ${EXPECTED_TOKEN} and nothing else.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL }
        }
      }),
      timeoutPromise
    ]);

    const durationMs = Date.now() - startedAt;
    const text = (response.text || '').trim();

    if (!text.includes(EXPECTED_TOKEN)) {
      return res.status(502).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: true,
        googleApiReachable: true,
        httpStatus: 502,
        errorCategory: 'UNEXPECTED_RESPONSE',
        model: TEST_MODEL,
        message: `Connected to Google Gemini API, but received unexpected text instead of ${EXPECTED_TOKEN}.`,
        durationMs
      });
    }

    return res.status(200).json({
      success: true,
      apiKeyConfigured: true,
      apiKeyValid: true,
      googleApiReachable: true,
      model: TEST_MODEL,
      message: 'Gemini API connection successful.',
      durationMs
    });
  } catch (err: unknown) {
    const durationMs = Date.now() - startedAt;
    const rawMsg = err instanceof Error ? err.message : String(err);
    const errMsg = sanitizeMessage(rawMsg, apiKey);
    const errLower = errMsg.toLowerCase();
    const httpStatus = extractHttpStatus(err);

    // 1. Timeout
    if (errMsg.includes('REQUEST_TIMEOUT') || (err instanceof Error && err.name === 'AbortError')) {
      return res.status(504).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: null,
        googleApiReachable: false,
        httpStatus: 504,
        errorCategory: 'REQUEST_TIMEOUT',
        model: TEST_MODEL,
        message: `Request to Google Gemini API timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)} seconds. This is a connection/latency timeout, not necessarily an invalid API key.`,
        durationMs
      });
    }

    // 2. Network connection failure
    if (
      errLower.includes('fetch failed') ||
      errLower.includes('enotfound') ||
      errLower.includes('econnrefused') ||
      errLower.includes('econnreset') ||
      errLower.includes('eai_again') ||
      errLower.includes('etimedout') ||
      errLower.includes('network') ||
      errLower.includes('socket hang up')
    ) {
      return res.status(502).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: null,
        googleApiReachable: false,
        httpStatus: 502,
        errorCategory: 'NETWORK_ERROR',
        model: TEST_MODEL,
        message: 'Network failure while trying to reach Google Gemini API servers. Check outbound network access.',
        durationMs
      });
    }

    // 3. Invalid API key (401/403 or API_KEY_INVALID / PERMISSION_DENIED)
    if (
      httpStatus === 401 ||
      httpStatus === 403 ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('PERMISSION_DENIED') ||
      errLower.includes('api key not valid') ||
      errLower.includes('invalid api key')
    ) {
      return res.status(httpStatus || 401).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: false,
        googleApiReachable: true,
        httpStatus: httpStatus || 401,
        errorCategory: 'INVALID_API_KEY',
        model: TEST_MODEL,
        message: 'Google rejected the GEMINI_API_KEY as invalid or unauthorized. Please verify the key in your environment variables.',
        durationMs
      });
    }

    // 4. Unsupported model (404 / NOT_FOUND)
    if (httpStatus === 404 || errMsg.includes('NOT_FOUND')) {
      return res.status(404).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: true,
        googleApiReachable: true,
        httpStatus: 404,
        errorCategory: 'UNSUPPORTED_MODEL',
        model: TEST_MODEL,
        message: `The configured test model (${TEST_MODEL}) was not found or is unsupported for this API key.`,
        durationMs
      });
    }

    // 5. Rate limit / quota exceeded (429 / RESOURCE_EXHAUSTED)
    if (httpStatus === 429 || errMsg.includes('RESOURCE_EXHAUSTED') || errLower.includes('quota')) {
      return res.status(429).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: true,
        googleApiReachable: true,
        httpStatus: 429,
        errorCategory: 'RATE_LIMIT_EXCEEDED',
        model: TEST_MODEL,
        message: 'Gemini API rate limit or quota exceeded. Your API key reached Google, but quota is currently exhausted.',
        durationMs
      });
    }

    // 6. Google server error (5xx / UNAVAILABLE / INTERNAL)
    if (
      (httpStatus !== undefined && httpStatus >= 500) ||
      errMsg.includes('UNAVAILABLE') ||
      errMsg.includes('INTERNAL')
    ) {
      return res.status(httpStatus || 503).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: true,
        googleApiReachable: true,
        httpStatus: httpStatus || 503,
        errorCategory: 'GOOGLE_SERVER_ERROR',
        model: TEST_MODEL,
        message: 'Google Gemini API servers returned a temporary server error (5xx). Please try again shortly.',
        durationMs
      });
    }

    // 7. Generic API error
    return res.status(httpStatus || 500).json({
      success: false,
      apiKeyConfigured: true,
      apiKeyValid: null,
      googleApiReachable: true,
      httpStatus: httpStatus || 500,
      errorCategory: 'API_ERROR',
      model: TEST_MODEL,
      message: errMsg || 'Unexpected error returned by Google Gemini API.',
      durationMs
    });
  }
}
