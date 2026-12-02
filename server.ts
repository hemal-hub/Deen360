import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distPath = path.resolve(__dirname, 'dist');
const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
const isExplicitDev =
  process.env.NODE_ENV === 'development' ||
  process.env.npm_lifecycle_event === 'dev';
const isProduction =
  process.env.NODE_ENV === 'production' || (!isExplicitDev && hasBuiltDist);

const RECITER_FOLDERS: Record<string, string> = {
  alafasy: 'Alafasy_128kbps',
  husary: 'Husary_128kbps',
  abdulbasit: 'Abdul_Basit_Murattal_192kbps',
};

// Small in-memory audio cache (max 40 clips) to speed up repeated Ayah playback & Range requests
const audioCache = new Map<string, Buffer>();
const MAX_AUDIO_CACHE = 40;

function cacheAudioClip(key: string, buf: Buffer) {
  if (audioCache.size >= MAX_AUDIO_CACHE) {
    const firstKey = audioCache.keys().next().value;
    if (firstKey) audioCache.delete(firstKey);
  }
  audioCache.set(key, buf);
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY)?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SCHOLAR_SYSTEM_INSTRUCTION = `You are Deen360 Assistant, a respectful, well-read Islamic knowledge companion designed for a global Muslim audience (including English and Bengali speakers).
Guidelines:
1. Respond in the language the user writes in (if Bengali, write clear, natural, respectful Bengali; if English, write clear, accessible English). You may include short verified Arabic verses or supplications with translation when helpful.
2. Ground answers in the Quran and authentic Hadith collections (Sahih al-Bukhari, Sahih Muslim, Sunan collections) and mention the Surah:Ayah or collection reference clearly.
3. Acknowledge mainstream scholarly differences respectfully (Hanafi, Shafi'i, Maliki, Hanbali) without sectarianism or polemics.
4. For personal legal rulings (fatwas), family disputes, or medical/financial rulings, provide general educational context and gently advise consulting a qualified local scholar or imam.
5. Keep responses structured, serene, concise (typically 100–220 words unless the user asks for an in-depth explanation), and easy to read on mobile screens. Do not use excessive emojis.`;

function extractErrorStatus(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; code?: number; message?: string };
  const rawMsg = typeof errObj?.message === 'string' ? errObj.message : String(error ?? '');
  let status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.code === 'number'
        ? errObj.code
        : 500;

  if (status === 500 && rawMsg.includes('"code":')) {
    const match = rawMsg.match(/"code"\s*:\s*(\d{3})/);
    if (match) status = Number(match[1]);
  }
  if (rawMsg === 'AI_TIMEOUT') {
    status = 504;
  }
  return { status, message: rawMsg };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildConversationContents(history: IncomingMessage[], latestUserMessage: string) {
  const rawTurns = [
    ...history.map((item) => ({
      role: (item.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      text: item.content.slice(0, 2000),
    })),
    {
      role: 'user' as const,
      text: latestUserMessage,
    },
  ];

  // Merge consecutive messages with the same role so prior failed user sends never produce invalid turns
  const merged: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const turn of rawTurns) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${turn.text}`;
    } else {
      merged.push({ role: turn.role, parts: [{ text: turn.text }] });
    }
  }
  // Ensure history starts with a user turn
  while (merged.length > 1 && merged[0].role !== 'user') {
    merged.shift();
  }
  return merged;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(
    (
      err: Error & { status?: number; type?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith('/api') && err) {
        res.status(err.status || 400).json({ error: 'Invalid request payload.' });
        return;
      }
      next(err);
    }
  );

  // Ensure API routes are never cached by browsers or Service Workers and handle preflight cleanly
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'deen360',
      aiConfigured: Boolean(getAiClient()),
    });
  });

  // Same-origin Quran audio proxy with full HTTP 206 Partial Content Range support for Android/iOS browsers
  app.get('/api/quran-audio/:reciter/:surah/:ayah', async (req, res) => {
    try {
      const { reciter, surah, ayah } = req.params;
      const folder = RECITER_FOLDERS[reciter];
      const surahNum = Number(surah);
      const ayahNum = Number(ayah);

      if (
        !folder ||
        !Number.isInteger(surahNum) ||
        surahNum < 1 ||
        surahNum > 114 ||
        !Number.isInteger(ayahNum) ||
        ayahNum < 1 ||
        ayahNum > 286
      ) {
        res.status(400).json({ error: 'Invalid reciter, surah, or ayah parameter.' });
        return;
      }

      const surahStr = String(surahNum).padStart(3, '0');
      const ayahStr = String(ayahNum).padStart(3, '0');
      const cacheKey = `${folder}/${surahStr}${ayahStr}`;

      let buffer = audioCache.get(cacheKey);
      if (!buffer) {
        const upstreamUrl = `https://everyayah.com/data/${folder}/${surahStr}${ayahStr}.mp3`;
        const upstream = await fetch(upstreamUrl);
        if (!upstream.ok) {
          res.status(502).json({ error: 'Unable to fetch Quran recitation audio.' });
          return;
        }
        const arrayBuf = await upstream.arrayBuffer();
        buffer = Buffer.from(arrayBuf);
        cacheAudioClip(cacheKey, buffer);
      }

      const totalLength = buffer.length;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      const rangeHeader = req.headers.range;
      if (rangeHeader && rangeHeader.startsWith('bytes=')) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
        const start = startStr ? Math.max(0, Number.parseInt(startStr, 10)) : 0;
        const end = endStr
          ? Math.min(totalLength - 1, Number.parseInt(endStr, 10))
          : totalLength - 1;

        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalLength) {
          res.status(416).setHeader('Content-Range', `bytes */${totalLength}`).end();
          return;
        }

        const chunk = buffer.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${totalLength}`);
        res.setHeader('Content-Length', String(chunk.length));
        res.send(chunk);
        return;
      }

      res.setHeader('Content-Length', String(totalLength));
      res.status(200).send(buffer);
    } catch (err) {
      console.error('Deen360 /api/quran-audio error:', err);
      res.status(502).json({ error: 'Failed to load Quran audio stream.' });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const { message, history, language } = (req.body ?? {}) as {
      message?: string;
      history?: IncomingMessage[];
      language?: 'en' | 'bn';
    };
    const isBn = language === 'bn';

    try {
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({
          error: isBn
            ? 'অনুগ্রহ করে পাঠানোর আগে একটি প্রশ্ন লিখুন।'
            : 'Please enter a question before sending.',
        });
        return;
      }

      const trimmedMessage = message.trim().slice(0, 2000);
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: isBn
            ? 'AI সহায়ক চালুর জন্য GEMINI_API_KEY সেট করা নেই। অনুগ্রহ করে Settings > Secrets প্যানেলে আপনার API key যাচাই করুন।'
            : 'The AI Scholar service is not configured yet. Please check your API key in the Settings > Secrets panel.',
          code: 'API_KEY_MISSING',
        });
        return;
      }

      const recentHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is IncomingMessage =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.content === 'string' &&
                item.content.trim().length > 0
            )
            .slice(-8)
        : [];

      const conversationContents = buildConversationContents(recentHistory, trimmedMessage);

      const langDirective = isBn
        ? '\nThe user currently has Bengali selected in Deen360; prefer clear Bengali unless they write entirely in English.'
        : '\nThe user currently has English selected in Deen360; prefer English unless they write in Bengali.';

      const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel; backoffMs: number }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, backoffMs: 0 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, backoffMs: 400 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, backoffMs: 1200 },
      ];

      let replyText = '';
      let lastError: unknown = null;

      for (const attempt of attempts) {
        if (attempt.backoffMs > 0) {
          await sleep(attempt.backoffMs);
        }
        try {
          const response = await Promise.race([
            ai.models.generateContent({
              model: attempt.model,
              contents: conversationContents,
              config: {
                systemInstruction: SCHOLAR_SYSTEM_INSTRUCTION + langDirective,
                thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('AI_TIMEOUT')), 12_000)
            ),
          ]);
          replyText = response.text?.trim() ?? '';
          if (replyText) break;
        } catch (err) {
          lastError = err;
          const { status } = extractErrorStatus(err);
          console.error(
            `Deen360 /api/chat model=${attempt.model} status=${status}:`,
            (err as Error)?.message
          );
          if (status === 400 || status === 401 || status === 403) {
            throw err;
          }
        }
      }

      if (!replyText) {
        if (lastError) throw lastError;
        res.status(502).json({
          error: isBn
            ? 'কোনো উত্তর পাওয়া যায়নি। অনুগ্রহ করে প্রশ্নটি পুনরায় লিখে চেষ্টা করুন।'
            : 'No response was returned. Please rephrase your question and try again.',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (error: unknown) {
      const { status, message: errMsg } = extractErrorStatus(error);
      console.error('Deen360 /api/chat error:', status, errMsg);

      if (status === 400 || status === 401 || status === 403) {
        res.status(status).json({
          error: isBn
            ? 'API key যাচাই করা যায়নি বা অনুমোদিত নয়। অনুগ্রহ করে Settings > Secrets প্যানেলে আপনার GEMINI_API_KEY পরীক্ষা করুন।'
            : 'Unable to authenticate with the AI service. Please verify your API key in the Settings > Secrets panel.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error: isBn
            ? 'AI সার্ভিসের বর্তমান কোটা শেষ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন অথবা Settings > Secrets প্যানেলে API key যাচাই করুন।'
            : 'The AI service has reached its rate limit. Please wait a moment and try again.',
        });
        return;
      }

      if (status === 503 || status === 504) {
        res.status(status).json({
          error: isBn
            ? 'AI সার্ভারে এই মুহূর্তে চাপ বেশি থাকায় উত্তর আসতে দেরি হচ্ছে। কয়েক সেকেন্ড পর "আবার চেষ্টা করুন" ট্যাপ করুন।'
            : 'The AI server is experiencing high demand right now. Please tap Retry in a few seconds.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: isBn
          ? 'এই মুহূর্তে AI সহায়কের সাথে সংযোগ করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
          : 'Unable to reach the AI Scholar assistant right now. Please try again shortly.',
      });
    }
  });

  // Never let unmatched /api/* routes fall through to SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    // Serve a WebSocket-free Vite client shim when HMR is disabled in middlewareMode
    // so CSS style injection (updateStyle/removeStyle) and import.meta.hot work without
    // attempting a doomed WebSocket connection to an unexposed port behind Cloud Run.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const data = {};
  return {
    get data() { return data; },
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Deen360 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Deen360 server:', err);
  process.exit(1);
});
