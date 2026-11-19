import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getConfiguredGeminiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') return null;
  return raw;
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  catalogContext?: string;
  messages?: IncomingMessage[];
}

const BASE_SYSTEM_INSTRUCTION = `You are PromiseMe AI, the single built-in assistant for promiseme.com — a high-graphics Manhwa & Webtoon publishing studio.
Your job is to:
1. Help readers find and discover manhwas from the user's catalog (match genre, story vibe, character names, or formats like PDF vs vertical image strips).
2. Answer questions about characters (height, weight, power level, description, backstory) using the provided catalog context.
3. Solve basic user problems clearly and concisely:
   - Uploading Manhwa: Click "Upload" or "Upload Manhwa", choose High-Graphics Images (PNG/JPG/WEBP vertical strips) or PDF Manhwa Format (.pdf).
   - Characters Section: Go to "Characters" tab, select your uploaded Manhwa, and add/edit characters with Height, Weight, Power Level, Description, Backstory, and portrait image.
   - Voices Section: Go to "Voices" tab to upload MP3/WAV/OGG/M4A audio, record directly from mic, or create speech cues linked to any Manhwa episode.
   - Community & Reddit Chat: Go to "Community" tab to upvote, comment with nested replies, or chat live — zero account or email verification required.
   - Colors & Theme: Click "Colors" or the Sun/Moon toggle in the top bar for Light/Dark mode and custom HEX accents.
Reply in the user's language (English, Hindi, or Hinglish) cleanly and keep answers practical and direct.`;

async function startServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getConfiguredGeminiKey());
    res.json({
      ok: true,
      service: 'promiseme-server',
      aiConfigured,
      mode: aiConfigured ? 'gemini' : 'local-finder',
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const catalogContext =
      typeof body.catalogContext === 'string'
        ? body.catalogContext.slice(0, 6000)
        : '';

    if (messages.length === 0) {
      res.status(400).json({ error: 'At least one message is required.' });
      return;
    }

    const apiKey = getConfiguredGeminiKey();
    if (!apiKey) {
      res.json({
        mode: 'local-finder',
        reason: 'API_KEY_NOT_CONFIGURED',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          timeout: 15000,
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contents = messages.slice(-16).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 8000) }],
      }));

      const fullInstruction = catalogContext
        ? `${BASE_SYSTEM_INSTRUCTION}\n\nCURRENT PROMISEME.COM CATALOG & CHARACTERS:\n${catalogContext}`
        : BASE_SYSTEM_INSTRUCTION;

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      let replyText: string | undefined;
      let lastError: unknown;

      for (const modelName of modelsToTry) {
        try {
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error(`Timeout calling ${modelName}`)), 15500);
          });
          const genPromise = ai.models.generateContent({
            model: modelName,
            contents,
            config:
              modelName === 'gemini-4-hydrogen'
                ? {
                    systemInstruction: fullInstruction,
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  }
                : {
                    systemInstruction: fullInstruction,
                  },
          });
          const response = await Promise.race([genPromise, timeoutPromise]);
          const text = response.text?.trim();
          if (text) {
            replyText = text;
            break;
          }
        } catch (attemptErr: unknown) {
          lastError = attemptErr;
          const errText =
            attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const isRecoverable =
            errText.includes('503') ||
            errText.includes('UNAVAILABLE') ||
            errText.includes('429') ||
            errText.includes('RESOURCE_EXHAUSTED') ||
            errText.includes('Timeout') ||
            errText.includes('aborted');
          if (!isRecoverable) {
            throw attemptErr;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      }

      if (!replyText) {
        if (lastError) throw lastError;
        res.status(502).json({
          error: 'The AI model returned an empty response. Please try again.',
        });
        return;
      }

      res.json({
        mode: 'gemini',
        reply: replyText,
      });
    } catch (err: unknown) {
      let message =
        err instanceof Error ? err.message : 'Upstream AI request failed.';
      try {
        const parsed = JSON.parse(message) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          message = parsed.error.message;
        }
      } catch {
        // Keep original message if not JSON
      }
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({
        error: message,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`promiseme.com server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
