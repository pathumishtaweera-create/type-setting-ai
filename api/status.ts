import { getConfiguredOpenRouterModel, getOpenRouterApiKey } from './_openrouter.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({
      error: 'METHOD_NOT_ALLOWED',
      message: 'Method not allowed. Use GET.'
    });
  }

  return res.status(200).json({
    status: 'ok',
    provider: 'openrouter',
    hasApiKey: !!getOpenRouterApiKey(),
    model: getConfiguredOpenRouterModel()
  });
}
