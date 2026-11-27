import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

const RECOGNITION_PROMPT = `You are a certified Sinhala palaeographer and handwriting recognition expert.
Analyze the handwritten Sinhala document in this image thoroughly.

TASK REQUIREMENTS:
1. Transcribe the handwritten text line-by-line accurately into clean Sinhala Unicode.
2. Maintain natural paragraph breaks, bullet points, numbered lists, and structure.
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

async function runRecognitionWithFallback(
  ai: GoogleGenAI,
  mimeType: string,
  cleanBase64: string
) {
  const contents = [
    {
      role: 'user',
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64
          }
        },
        {
          text: RECOGNITION_PROMPT
        }
      ]
    }
  ];

  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('503_PRIMARY_TIMEOUT')), 12000)
    );
    return await Promise.race([
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      }),
      timeoutPromise
    ]);
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const isTransient =
      errMsg.includes('503') ||
      errMsg.includes('UNAVAILABLE') ||
      errMsg.includes('429') ||
      errMsg.includes('RESOURCE_EXHAUSTED') ||
      errMsg.includes('TIMEOUT');

    if (!isTransient) {
      throw err;
    }

    // Fallback to gemini-3.1-flash-lite if gemini-4-hydrogen is slow or under temporary high demand
    return await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
      }
    });
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'METHOD_NOT_ALLOWED',
      message: 'Method not allowed. Use POST.'
    });
  }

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

    const safeMimeType =
      typeof mimeType === 'string' && mimeType.startsWith('image/')
        ? mimeType
        : 'image/png';

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'MISSING_API_KEY',
        message:
          'Gemini API key is not configured. Please add GEMINI_API_KEY in Vercel Environment Variables (or local .env).'
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    // Strip data:image/...;base64, prefix if present
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

    const response = await runRecognitionWithFallback(ai, safeMimeType, cleanBase64);

    const responseText = response.text || '{}';
    try {
      const parsed = JSON.parse(responseText);
      return res.status(200).json(parsed);
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          return res.status(200).json(parsed);
        } catch {
          // Fall through to raw transcription fallback
        }
      }
      return res.status(200).json({
        title: 'හඳුනාගත් සිංහල ලේඛනය',
        transcription: responseText,
        unclearWords: []
      });
    }
  } catch (err: unknown) {
    console.error('Handwriting recognition API error:', err);
    const message =
      err instanceof Error ? err.message : 'Error occurred during handwriting recognition.';
    return res.status(500).json({
      error: 'RECOGNITION_ERROR',
      message
    });
  }
}
