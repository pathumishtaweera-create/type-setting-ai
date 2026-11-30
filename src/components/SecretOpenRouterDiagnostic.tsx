import React, { useState } from 'react';
import {
  Wifi,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowLeft
} from 'lucide-react';

export interface OpenRouterDiagnosticResult {
  success: boolean;
  apiKeyConfigured: boolean;
  apiKeyValid?: boolean | null;
  googleApiReachable: boolean;
  openRouterReachable?: boolean;
  httpStatus?: number;
  errorCategory?: string;
  model: string;
  message: string;
  durationMs: number;
}

export const SECRET_DIAGNOSTIC_PATH = '/_system/openrouter-test';

export const SecretOpenRouterDiagnostic: React.FC = () => {
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState<OpenRouterDiagnosticResult | null>(null);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setResult(null);
    const startedAt = performance.now();

    try {
      const response = await fetch('/api/gemini-test', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });

      const elapsedMs = Math.round(performance.now() - startedAt);
      const rawText = await response.text();
      let data: Partial<OpenRouterDiagnosticResult> = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: rawText };
        }
      }

      const reachable = data.openRouterReachable ?? data.googleApiReachable ?? false;

      setResult({
        success: Boolean(data.success && response.ok),
        apiKeyConfigured: data.apiKeyConfigured ?? response.status !== 503,
        apiKeyValid: data.apiKeyValid ?? null,
        googleApiReachable: reachable,
        openRouterReachable: reachable,
        httpStatus: data.httpStatus ?? response.status,
        errorCategory: data.errorCategory,
        model: data.model || 'google/gemini-4-argon',
        message:
          data.message ||
          (response.ok
            ? 'OpenRouter connection successful.'
            : `Connection test failed with HTTP ${response.status}.`),
        durationMs: typeof data.durationMs === 'number' ? data.durationMs : elapsedMs
      });
    } catch (err: unknown) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      setResult({
        success: false,
        apiKeyConfigured: false,
        apiKeyValid: null,
        googleApiReachable: false,
        openRouterReachable: false,
        errorCategory: 'CLIENT_NETWORK_ERROR',
        model: 'google/gemini-4-argon',
        message:
          err instanceof Error
            ? `Failed to reach backend endpoint (/api/gemini-test): ${err.message}`
            : 'Failed to reach backend endpoint (/api/gemini-test).',
        durationMs: elapsedMs
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 flex flex-col font-sans p-4 sm:p-8">
      <div className="max-w-3xl w-full mx-auto space-y-4">
        <div>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 bg-white hover:bg-stone-100 border border-stone-200 px-3 py-1.5 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Application</span>
          </a>
        </div>

        <section className="bg-white rounded-xl border border-stone-200 shadow-xs p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4 text-stone-700" />
              </div>
              <div>
                <h1 className="text-base font-bold text-stone-900">
                  OpenRouter &amp; Gemini 4 Argon Connection
                </h1>
                <p className="text-xs text-stone-500 mt-0.5">
                  Independently verify that OPENROUTER_API_KEY is valid and the configured model (google/gemini-4-argon) responds through OpenRouter.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white transition-colors shadow-xs disabled:opacity-50 shrink-0"
            >
              {isTesting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Testing Connection...</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>Test OpenRouter Connection</span>
                </>
              )}
            </button>
          </div>

          {result && (
            <div
              className={`mt-5 p-4 rounded-lg border text-xs ${
                result.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 space-y-2">
                  <p className="font-semibold">{result.message}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] opacity-90">
                    <span>
                      <strong>Model Returned:</strong> {result.model}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <strong>Time taken:</strong> {result.durationMs} ms
                    </span>
                    <span>
                      <strong>API Key Configured:</strong> {result.apiKeyConfigured ? 'Yes' : 'No'}
                    </span>
                    <span>
                      <strong>OpenRouter Reachable:</strong>{' '}
                      {(result.openRouterReachable ?? result.googleApiReachable) ? 'Yes' : 'No'}
                    </span>
                    {!result.success && result.errorCategory && (
                      <span>
                        <strong>Error Category:</strong> {result.errorCategory}
                        {result.httpStatus ? ` (HTTP ${result.httpStatus})` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
