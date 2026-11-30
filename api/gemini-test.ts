import {
  callOpenRouterChat,
  classifyOpenRouterError,
  getConfiguredOpenRouterModel,
  getOpenRouterApiKey
} from './_openrouter.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

const EXPECTED_TOKEN = 'OPENROUTER_CONNECTION_SUCCESS';
const TEST_TIMEOUT_MS = 20000;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const configuredModel = getConfiguredOpenRouterModel();
  const apiKey = getOpenRouterApiKey();

  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({
      success: false,
      apiKeyConfigured: !!apiKey,
      googleApiReachable: false,
      openRouterReachable: false,
      errorCategory: 'METHOD_NOT_ALLOWED',
      model: configuredModel,
      message: 'Method not allowed. Use GET.',
      durationMs: 0
    });
  }

  const startedAt = Date.now();

  if (!apiKey) {
    return res.status(503).json({
      success: false,
      apiKeyConfigured: false,
      apiKeyValid: false,
      googleApiReachable: false,
      openRouterReachable: false,
      httpStatus: 503,
      errorCategory: 'MISSING_API_KEY',
      model: configuredModel,
      message: 'OPENROUTER_API_KEY is not configured on the server.',
      durationMs: Date.now() - startedAt
    });
  }

  try {
    const result = await callOpenRouterChat({
      apiKey,
      model: configuredModel,
      temperature: 0,
      maxTokens: 64,
      timeoutMs: TEST_TIMEOUT_MS,
      messages: [
        {
          role: 'user',
          content: `Reply with the exact string ${EXPECTED_TOKEN} and nothing else.`
        }
      ]
    });

    const durationMs = Date.now() - startedAt;
    const text = result.text.trim();

    if (!text.includes(EXPECTED_TOKEN)) {
      return res.status(502).json({
        success: false,
        apiKeyConfigured: true,
        apiKeyValid: true,
        googleApiReachable: true,
        openRouterReachable: true,
        httpStatus: 502,
        errorCategory: 'UNEXPECTED_RESPONSE',
        model: result.returnedModel,
        message: `Connected to OpenRouter (${result.returnedModel}), but received unexpected response text instead of ${EXPECTED_TOKEN}.`,
        durationMs
      });
    }

    return res.status(200).json({
      success: true,
      apiKeyConfigured: true,
      apiKeyValid: true,
      googleApiReachable: true,
      openRouterReachable: true,
      model: result.returnedModel,
      message: `OpenRouter connection successful using ${result.returnedModel}.`,
      durationMs
    });
  } catch (err: unknown) {
    const durationMs = Date.now() - startedAt;
    const classified = classifyOpenRouterError({
      err,
      model: configuredModel,
      timeoutMs: TEST_TIMEOUT_MS,
      apiKey
    });

    console.error(
      `OpenRouter diagnostic error [${classified.errorCategory}] HTTP ${classified.httpStatus} (model: ${configuredModel})`
    );

    return res.status(classified.httpStatus).json({
      success: false,
      apiKeyConfigured: true,
      apiKeyValid: classified.apiKeyValid,
      googleApiReachable: classified.reachable,
      openRouterReachable: classified.reachable,
      httpStatus: classified.httpStatus,
      errorCategory: classified.errorCategory,
      model: configuredModel,
      message: classified.message,
      durationMs
    });
  }
}
