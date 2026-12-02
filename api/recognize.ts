import {
  callOpenRouterChat,
  classifyOpenRouterError,
  getConfiguredOpenRouterModel,
  getOpenRouterApiKey
} from './_openrouter.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

const RECOGNITION_TIMEOUT_MS = 50000;

const RECOGNITION_PROMPT = `You are a certified Sinhala palaeographer and handwriting recognition expert.
Analyze the handwritten Sinhala document in this image thoroughly.

TASK REQUIREMENTS:
1. Transcribe the handwritten text line-by-line accurately into clean Sinhala Unicode.
2. Do NOT translate, summarise, rewrite, or silently correct original spelling or grammar. Preserve the writer's original wording, punctuation, sentence order, paragraph breaks, bullet points, numbered lists, and layout as closely as possible.
3. UNCLEAR WORDS DISCIPLINE (CRITICAL):
   - Whenever a word, character, or phrase is smudged, faint, illegible, or you lack high confidence:
     * DO NOT guess or invent words to fill gaps.
     * In the main transcription, do NOT insert labels like [අපැහැදිලි]. Instead, leave a clean placeholder "____" or blank at that exact spot.
     * Record EVERY unclear word separately in the 'unclearWords' list.
   - For each unclear word item:
     * id: unique string identifier (e.g. "u-1", "u-2")
     * wordSnippet: the unreadable word or visible tentative letter traces (e.g. "ක#කෙහි" or "?")
     * context: the surrounding phrase or sentence showing where it appears
     * lineNumber: integer line number where it occurs in the transcription (1-indexed)
     * pageNumber: 1
     * note: brief explanation in Sinhala of why it is unclear and possible candidate words based on grammar/context.

Output strictly valid JSON (no markdown fences, just JSON):
{
  "title": "ලේඛනයේ නම හෝ මාතෘකාව",
  "transcription": "සම්පූර්ණ සිංහල පිටපත මෙතැනට (අපැහැදිලි තැන්වලට ____ පමණක් යොදන්න, කිසිසේත් [අපැහැදිලි] ලේබල් නොයොදන්න)...",
  "unclearWords": [
    {
      "id": "u-1",
      "wordSnippet": "අපැහැදිලි වචන කොටස",
      "context": "වචනය පිහිටි වාක්‍ය ඛණ්ඩය",
      "lineNumber": 1,
      "pageNumber": 1,
      "note": "අපැහැදිලි වීමට හේතුව සහ විකල්ප අනුමාන"
    }
  ]
}`;

function parseRecognitionJson(responseText: string): {
  title: string;
  transcription: string;
  unclearWords: unknown[];
} {
  const stripped = responseText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string) => {
    const parsed = JSON.parse(candidate) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      return {
        title: typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : 'හඳුනාගත් සිංහල ලේඛනය',
        transcription: typeof parsed.transcription === 'string' ? parsed.transcription : '',
        unclearWords: Array.isArray(parsed.unclearWords) ? parsed.unclearWords : []
      };
    }
    return null;
  };

  try {
    const direct = tryParse(stripped);
    if (direct) return direct;
  } catch {
    // Try extracting the outermost JSON object
  }

  const jsonMatch = stripped.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const extracted = tryParse(jsonMatch[0]);
      if (extracted) return extracted;
    } catch {
      // Fall through to raw transcription fallback
    }
  }

  return {
    title: 'හඳුනාගත් සිංහල ලේඛනය',
    transcription: stripped,
    unclearWords: []
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'METHOD_NOT_ALLOWED',
      message: 'Method not allowed. Use POST.'
    });
  }

  const configuredModel = getConfiguredOpenRouterModel();
  const apiKey = getOpenRouterApiKey();

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({
          error: 'INVALID_JSON',
          message: 'Request body must be valid JSON.'
        });
      }
    }

    if (!body || typeof body !== 'object') {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Request body is required.'
      });
    }

    const { imageBase64, mimeType = 'image/png' } = body as {
      imageBase64?: unknown;
      mimeType?: unknown;
    };

    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      return res.status(400).json({
        error: 'MISSING_IMAGE',
        message: 'Image data is required.'
      });
    }

    if (!apiKey) {
      console.error(
        `Handwriting recognition error [MISSING_API_KEY] HTTP 503 (model: ${configuredModel}): OPENROUTER_API_KEY is missing.`
      );
      return res.status(503).json({
        error: 'SERVICE_UNAVAILABLE',
        message: 'Document recognition service is temporarily unavailable. Please try again later.'
      });
    }

    let safeMimeType =
      typeof mimeType === 'string' && mimeType.startsWith('image/')
        ? mimeType.toLowerCase()
        : 'image/png';
    if (safeMimeType === 'image/jpg') {
      safeMimeType = 'image/jpeg';
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    if (!cleanBase64) {
      return res.status(400).json({
        error: 'MISSING_IMAGE',
        message: 'Image data is required.'
      });
    }

    const dataUrl = `data:${safeMimeType};base64,${cleanBase64}`;

    const result = await callOpenRouterChat({
      apiKey,
      model: configuredModel,
      temperature: 0.1,
      timeoutMs: RECOGNITION_TIMEOUT_MS,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: RECOGNITION_PROMPT
            },
            {
              type: 'image_url',
              image_url: {
                url: dataUrl
              }
            }
          ]
        }
      ]
    });

    if (!result.text || !result.text.trim()) {
      console.error(
        `Handwriting recognition error [UNEXPECTED_RESPONSE] HTTP 502 (model: ${result.returnedModel}): Empty recognition response.`
      );
      return res.status(502).json({
        error: 'UNEXPECTED_RESPONSE',
        message: 'Unable to read the uploaded document clearly. Please try again.'
      });
    }

    const parsed = parseRecognitionJson(result.text);

    return res.status(200).json({
      title: parsed.title,
      transcription: parsed.transcription,
      unclearWords: parsed.unclearWords,
      model: result.returnedModel
    });
  } catch (err: unknown) {
    const classified = classifyOpenRouterError({
      err,
      model: configuredModel,
      timeoutMs: RECOGNITION_TIMEOUT_MS,
      apiKey
    });

    // Preserve detailed sanitized server logs for administrator troubleshooting (never API keys or document contents)
    console.error(
      `Handwriting recognition error [${classified.errorCategory}] HTTP ${classified.httpStatus} (model: ${configuredModel}): ${classified.message}`
    );

    const customerSafeMessage = (() => {
      switch (classified.errorCategory) {
        case 'INSUFFICIENT_CREDITS':
          return 'Usage limit reached. Please contact the administrator for additional credits.';
        case 'NETWORK_ERROR':
          return 'Unable to reach the recognition service. Please check your internet connection and try again.';
        case 'REQUEST_TIMEOUT':
          return 'The document took too long to process. Please try again.';
        case 'RATE_LIMIT_EXCEEDED':
          return 'The recognition service is currently busy. Please wait a moment and try again.';
        default:
          return 'The document recognition service is temporarily unavailable. Please try again later.';
      }
    })();

    return res.status(classified.httpStatus).json({
      error: classified.errorCategory,
      message: customerSafeMessage
    });
  }
}
