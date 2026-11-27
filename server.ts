import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Support large base64 image uploads (up to 50MB)
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // API endpoint for Sinhala Handwriting Recognition
  app.post('/api/recognize', async (req, res) => {
    try {
      const { imageBase64, mimeType = 'image/png' } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: 'Image data is required.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'MISSING_API_KEY',
          message: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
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
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');

      const prompt = `You are a certified Sinhala palaeographer and handwriting recognition expert.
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

      // gemini-2.5-flash is ideal for fast and accurate multimodal OCR
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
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
                text: prompt
              }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json'
        }
      });

      const responseText = response.text || '{}';
      try {
        const parsed = JSON.parse(responseText);
        return res.json(parsed);
      } catch {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return res.json(parsed);
        }
        return res.json({
          title: 'හඳුනාගත් සිංහල ලේඛනය',
          transcription: responseText,
          unclearWords: []
        });
      }
    } catch (err: any) {
      console.error('Handwriting recognition API error:', err);
      return res.status(500).json({
        error: 'RECOGNITION_ERROR',
        message: err.message || 'Error occurred during handwriting recognition.'
      });
    }
  });

  // Health and API status
  app.get('/api/status', (_req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: !!process.env.GEMINI_API_KEY
    });
  });

  // Dev server with Vite middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
