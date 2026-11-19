import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  SEED_ABOUT,
  SEED_CHARACTERS,
  SEED_EPISODE_COMMENTS,
  SEED_LIVE_CHAT,
  SEED_REDDIT_POSTS,
  SEED_SERIES,
  SEED_VOICES,
} from './src/data/seedData.ts';
import {
  AboutProfile,
  CommunityChatMsg,
  EpisodeComment,
  GlobalStateSnapshot,
  GlobalSyncEvent,
  ManhwaCharacter,
  ManhwaEpisode,
  ManhwaSeries,
  RedditComment,
  RedditPost,
  SocialHandle,
  VoiceTrack,
} from './src/types/manhwa.ts';
import {
  insertNestedReply,
  mergeEpisodeIntoSeries,
  upsertById,
} from './src/utils/manhwaLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '.data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const DB_FILE = path.join(DATA_DIR, 'promiseme-db.json');

function ensureDataDirs(): void {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

function createInitialState(): GlobalStateSnapshot {
  return {
    seriesList: structuredClone(SEED_SERIES),
    characters: structuredClone(SEED_CHARACTERS),
    voices: structuredClone(SEED_VOICES),
    redditPosts: structuredClone(SEED_REDDIT_POSTS),
    liveChatMessages: structuredClone(SEED_LIVE_CHAT),
    episodeComments: structuredClone(SEED_EPISODE_COMMENTS),
    aboutProfile: structuredClone(SEED_ABOUT),
    updatedAt: new Date().toISOString(),
  };
}

function loadPersistedState(): GlobalStateSnapshot {
  ensureDataDirs();
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<GlobalStateSnapshot>;
      const base = createInitialState();
      return {
        seriesList: Array.isArray(parsed.seriesList) ? parsed.seriesList : base.seriesList,
        characters: Array.isArray(parsed.characters) ? parsed.characters : base.characters,
        voices: Array.isArray(parsed.voices) ? parsed.voices : base.voices,
        redditPosts: Array.isArray(parsed.redditPosts) ? parsed.redditPosts : base.redditPosts,
        liveChatMessages: Array.isArray(parsed.liveChatMessages)
          ? parsed.liveChatMessages
          : base.liveChatMessages,
        episodeComments: Array.isArray(parsed.episodeComments)
          ? parsed.episodeComments
          : base.episodeComments,
        aboutProfile: parsed.aboutProfile || base.aboutProfile,
        updatedAt: parsed.updatedAt || base.updatedAt,
      };
    }
  } catch (err) {
    console.error('Failed to load .data/promiseme-db.json, starting fresh:', err);
  }
  const seeded = createInitialState();
  savePersistedState(seeded);
  return seeded;
}

function savePersistedState(state: GlobalStateSnapshot): void {
  ensureDataDirs();
  state.updatedAt = new Date().toISOString();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function applyCommentDelta(
  comments: RedditComment[],
  commentId: string,
  delta: number
): RedditComment[] {
  return comments.map((c) => {
    if (c.id === commentId) {
      return { ...c, score: c.score + delta };
    }
    if (c.replies.length > 0) {
      return { ...c, replies: applyCommentDelta(c.replies, commentId, delta) };
    }
    return c;
  });
}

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
   - Uploading Manhwa: Click "Upload" or "Upload Manhwa", choose High-Graphics Images (PNG/JPG/WEBP vertical strips) or PDF Manhwa Format (.pdf). Every upload is immediately shared globally for all readers.
   - Characters Section: Go to "Characters" tab, select your uploaded Manhwa, and add/edit characters with Height, Weight, Power Level, Description, Backstory, and portrait image.
   - Voices Section: Go to "Voices" tab to upload MP3/WAV/OGG/M4A audio, record directly from mic, or create speech cues linked to any Manhwa episode — visible and playable by everyone.
   - Community & Comments: Episode comments under each chapter plus Reddit-style threads and Live Chat are live and shared globally with zero email or OTP verification required.
   - Colors & Theme: Click "Colors" or the Sun/Moon toggle in the top bar for Light/Dark mode and custom HEX accents.
Reply in the user's language (English, Hindi, or Hinglish) cleanly and keep answers practical and direct.`;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const db = loadPersistedState();

  function broadcast(event: GlobalSyncEvent): void {
    const payload = JSON.stringify(event);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'connected',
        onlineCount: wss.clients.size,
      } satisfies GlobalSyncEvent)
    );
    broadcast({ type: 'presence:count', onlineCount: wss.clients.size });

    ws.on('close', () => {
      broadcast({ type: 'presence:count', onlineCount: wss.clients.size });
    });
  });

  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Binary media upload route BEFORE express.json() so raw buffers stay intact
  app.post(
    '/api/media',
    express.raw({ type: '*/*', limit: '50mb' }),
    (req: Request, res: Response) => {
      ensureDataDirs();
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        res.status(400).json({ error: 'Uploaded file is empty.' });
        return;
      }
      const rawPrefix =
        typeof req.query.prefix === 'string' ? req.query.prefix : 'media';
      const safePrefix = rawPrefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'media';
      const id = `${safePrefix}_${Date.now().toString(36)}_${crypto
        .randomBytes(4)
        .toString('hex')}`;
      const mimeType =
        (typeof req.headers['content-type'] === 'string' &&
          req.headers['content-type'].split(';')[0].trim()) ||
        'application/octet-stream';

      const binPath = path.join(MEDIA_DIR, id);
      const metaPath = path.join(MEDIA_DIR, `${id}.json`);
      fs.writeFileSync(binPath, buf);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({ id, mimeType, size: buf.length, createdAt: new Date().toISOString() }),
        'utf8'
      );

      res.status(201).json({
        id,
        url: `/api/media/${id}`,
        mimeType,
        size: buf.length,
      });
    }
  );

  // Serve globally uploaded images, PDFs, and audio files inline
  app.get('/api/media/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }
    const binPath = path.join(MEDIA_DIR, id);
    const metaPath = path.join(MEDIA_DIR, `${id}.json`);
    if (!fs.existsSync(binPath)) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    let mimeType = 'application/octet-stream';
    try {
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
          mimeType?: string;
        };
        if (meta.mimeType) mimeType = meta.mimeType;
      }
    } catch {
      // default mimeType
    }
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(binPath);
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getConfiguredGeminiKey());
    res.json({
      ok: true,
      service: 'promiseme-server',
      syncEnabled: true,
      onlineUsers: wss.clients.size,
      aiConfigured,
      mode: aiConfigured ? 'gemini' : 'local-finder',
    });
  });

  // Authoritative global state snapshot
  app.get('/api/state', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(db);
  });

  // Global Series + Episode uploads
  app.post('/api/series', (req: Request, res: Response) => {
    const series = req.body?.series as ManhwaSeries | undefined;
    if (!series || !series.id || !series.title || !Array.isArray(series.episodes)) {
      res.status(400).json({ error: 'Valid series payload required.' });
      return;
    }
    db.seriesList = upsertById(db.seriesList, series, true);
    savePersistedState(db);
    broadcast({ type: 'series:created', series });
    res.status(201).json({ series });
  });

  app.post('/api/series/:id/episodes', (req: Request, res: Response) => {
    const seriesId = String(req.params.id || '');
    const episode = req.body?.episode as ManhwaEpisode | undefined;
    if (!episode || !episode.id || !episode.title) {
      res.status(400).json({ error: 'Valid episode payload required.' });
      return;
    }
    const target = db.seriesList.find((s) => s.id === seriesId);
    if (!target) {
      res.status(404).json({ error: 'Series not found.' });
      return;
    }
    const normalizedEp: ManhwaEpisode = {
      ...episode,
      seriesId,
      number: target.episodes.some((e) => e.id === episode.id)
        ? episode.number
        : target.episodes.length + 1,
    };
    db.seriesList = mergeEpisodeIntoSeries(db.seriesList, seriesId, normalizedEp);
    savePersistedState(db);
    broadcast({ type: 'episode:created', seriesId, episode: normalizedEp });
    res.status(201).json({ episode: normalizedEp });
  });

  app.post('/api/series/:id/view', (req: Request, res: Response) => {
    const seriesId = String(req.params.id || '');
    const target = db.seriesList.find((s) => s.id === seriesId);
    if (!target) {
      res.status(404).json({ error: 'Series not found.' });
      return;
    }
    const updated: ManhwaSeries = { ...target, views: target.views + 1 };
    db.seriesList = upsertById(db.seriesList, updated, false);
    savePersistedState(db);
    broadcast({ type: 'series:updated', series: updated });
    res.json({ series: updated });
  });

  app.post('/api/series/:id/like', (req: Request, res: Response) => {
    const seriesId = String(req.params.id || '');
    const target = db.seriesList.find((s) => s.id === seriesId);
    if (!target) {
      res.status(404).json({ error: 'Series not found.' });
      return;
    }
    const updated: ManhwaSeries = { ...target, likes: target.likes + 1 };
    db.seriesList = upsertById(db.seriesList, updated, false);
    savePersistedState(db);
    broadcast({ type: 'series:updated', series: updated });
    res.json({ series: updated });
  });

  app.post('/api/series/:id/episodes/:epId/like', (req: Request, res: Response) => {
    const seriesId = String(req.params.id || '');
    const epId = String(req.params.epId || '');
    const target = db.seriesList.find((s) => s.id === seriesId);
    if (!target) {
      res.status(404).json({ error: 'Series not found.' });
      return;
    }
    const updated: ManhwaSeries = {
      ...target,
      likes: target.likes + 1,
      episodes: target.episodes.map((ep) =>
        ep.id === epId ? { ...ep, likes: ep.likes + 1 } : ep
      ),
    };
    db.seriesList = upsertById(db.seriesList, updated, false);
    savePersistedState(db);
    broadcast({ type: 'series:updated', series: updated });
    res.json({ series: updated });
  });

  // Global Episode Comments (directly under Manhwa chapters in Reader)
  app.post('/api/episodes/:episodeId/comments', (req: Request, res: Response) => {
    const episodeId = String(req.params.episodeId || '');
    const comment = req.body?.comment as EpisodeComment | undefined;
    if (!comment || !comment.id || !comment.body?.trim()) {
      res.status(400).json({ error: 'Comment body required.' });
      return;
    }
    const normalized: EpisodeComment = {
      ...comment,
      episodeId,
      body: comment.body.trim().slice(0, 2000),
      author: (comment.author || 'u/manhwa_fan').slice(0, 60),
    };
    db.episodeComments = upsertById(db.episodeComments, normalized, true);
    savePersistedState(db);
    broadcast({ type: 'episodeComment:created', comment: normalized });
    res.status(201).json({ comment: normalized });
  });

  // Global Characters
  app.post('/api/characters', (req: Request, res: Response) => {
    const character = req.body?.character as ManhwaCharacter | undefined;
    if (!character || !character.id || !character.name) {
      res.status(400).json({ error: 'Valid character payload required.' });
      return;
    }
    db.characters = upsertById(db.characters, character, true);
    savePersistedState(db);
    broadcast({ type: 'character:created', character });
    res.status(201).json({ character });
  });

  app.put('/api/characters/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const patch = req.body?.character as ManhwaCharacter | undefined;
    if (!patch) {
      res.status(400).json({ error: 'Character payload required.' });
      return;
    }
    const updated = { ...patch, id };
    db.characters = upsertById(db.characters, updated, true);
    savePersistedState(db);
    broadcast({ type: 'character:updated', character: updated });
    res.json({ character: updated });
  });

  app.delete('/api/characters/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    db.characters = db.characters.filter((c) => c.id !== id);
    savePersistedState(db);
    broadcast({ type: 'character:deleted', id });
    res.json({ ok: true, id });
  });

  // Global Voices
  app.post('/api/voices', (req: Request, res: Response) => {
    const voice = req.body?.voice as VoiceTrack | undefined;
    if (!voice || !voice.id || !voice.title) {
      res.status(400).json({ error: 'Valid voice payload required.' });
      return;
    }
    db.voices = upsertById(db.voices, voice, true);
    savePersistedState(db);
    broadcast({ type: 'voice:created', voice });
    res.status(201).json({ voice });
  });

  app.delete('/api/voices/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    db.voices = db.voices.filter((v) => v.id !== id);
    savePersistedState(db);
    broadcast({ type: 'voice:deleted', id });
    res.json({ ok: true, id });
  });

  // Global Reddit Posts, Votes & Nested Comments
  app.post('/api/posts', (req: Request, res: Response) => {
    const post = req.body?.post as RedditPost | undefined;
    if (!post || !post.id || !post.title?.trim() || !post.body?.trim()) {
      res.status(400).json({ error: 'Valid post payload required.' });
      return;
    }
    const cleanPost: RedditPost = {
      ...post,
      userVote: 0,
      comments: Array.isArray(post.comments) ? post.comments : [],
    };
    db.redditPosts = upsertById(db.redditPosts, cleanPost, true);
    savePersistedState(db);
    broadcast({ type: 'post:created', post: cleanPost });
    res.status(201).json({ post: cleanPost });
  });

  app.post('/api/posts/:id/vote', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const delta = Number(req.body?.delta || 0);
    if (!Number.isFinite(delta) || Math.abs(delta) > 2) {
      res.status(400).json({ error: 'Invalid vote delta.' });
      return;
    }
    const target = db.redditPosts.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const updated: RedditPost = { ...target, score: target.score + delta };
    db.redditPosts = upsertById(db.redditPosts, updated, false);
    savePersistedState(db);
    broadcast({ type: 'post:updated', post: updated });
    res.json({ post: updated });
  });

  app.post('/api/posts/:id/comments', (req: Request, res: Response) => {
    const postId = String(req.params.id || '');
    const comment = req.body?.comment as RedditComment | undefined;
    const parentCommentId =
      typeof req.body?.parentCommentId === 'string'
        ? req.body.parentCommentId
        : undefined;
    if (!comment || !comment.id || !comment.body?.trim()) {
      res.status(400).json({ error: 'Comment payload required.' });
      return;
    }
    const target = db.redditPosts.find((p) => p.id === postId);
    if (!target) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const cleanComment: RedditComment = {
      ...comment,
      userVote: 0,
      replies: [],
    };
    const updated: RedditPost = {
      ...target,
      comments: !parentCommentId
        ? [cleanComment, ...target.comments]
        : insertNestedReply(target.comments, parentCommentId, cleanComment),
    };
    db.redditPosts = upsertById(db.redditPosts, updated, false);
    savePersistedState(db);
    broadcast({ type: 'post:updated', post: updated });
    res.status(201).json({ post: updated });
  });

  app.post('/api/posts/:id/comments/:commentId/vote', (req: Request, res: Response) => {
    const postId = String(req.params.id || '');
    const commentId = String(req.params.commentId || '');
    const delta = Number(req.body?.delta || 0);
    if (!Number.isFinite(delta) || Math.abs(delta) > 2) {
      res.status(400).json({ error: 'Invalid vote delta.' });
      return;
    }
    const target = db.redditPosts.find((p) => p.id === postId);
    if (!target) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const updated: RedditPost = {
      ...target,
      comments: applyCommentDelta(target.comments, commentId, delta),
    };
    db.redditPosts = upsertById(db.redditPosts, updated, false);
    savePersistedState(db);
    broadcast({ type: 'post:updated', post: updated });
    res.json({ post: updated });
  });

  // Global Live Chat Messages
  app.post('/api/chat-messages', (req: Request, res: Response) => {
    const message = req.body?.message as CommunityChatMsg | undefined;
    if (!message || !message.id || !message.text?.trim()) {
      res.status(400).json({ error: 'Valid chat message required.' });
      return;
    }
    db.liveChatMessages = upsertById(db.liveChatMessages, message, false);
    savePersistedState(db);
    broadcast({ type: 'chat:created', message });
    res.status(201).json({ message });
  });

  // Global About & Social Handles
  app.put('/api/about', (req: Request, res: Response) => {
    const patch = req.body?.patch as Partial<AboutProfile> | undefined;
    if (!patch) {
      res.status(400).json({ error: 'About patch required.' });
      return;
    }
    db.aboutProfile = { ...db.aboutProfile, ...patch };
    savePersistedState(db);
    broadcast({ type: 'about:updated', aboutProfile: db.aboutProfile });
    res.json({ aboutProfile: db.aboutProfile });
  });

  app.post('/api/about/social', (req: Request, res: Response) => {
    const handle = req.body?.handle as SocialHandle | undefined;
    if (!handle || !handle.id || !handle.url) {
      res.status(400).json({ error: 'Social handle payload required.' });
      return;
    }
    db.aboutProfile = {
      ...db.aboutProfile,
      socialHandles: upsertById(db.aboutProfile.socialHandles, handle, false),
    };
    savePersistedState(db);
    broadcast({ type: 'about:updated', aboutProfile: db.aboutProfile });
    res.status(201).json({ aboutProfile: db.aboutProfile });
  });

  app.delete('/api/about/social/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    db.aboutProfile = {
      ...db.aboutProfile,
      socialHandles: db.aboutProfile.socialHandles.filter((h) => h.id !== id),
    };
    savePersistedState(db);
    broadcast({ type: 'about:updated', aboutProfile: db.aboutProfile });
    res.json({ aboutProfile: db.aboutProfile });
  });

  // Single PromiseMe Helper AI endpoint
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`promiseme.com server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
