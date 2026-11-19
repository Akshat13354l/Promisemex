import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  SEED_ABOUT,
  SEED_CHARACTERS,
  SEED_EPISODE_COMMENTS,
  SEED_LIVE_CHAT,
  SEED_REDDIT_POSTS,
  SEED_SERIES,
  SEED_VOICES,
} from '../data/seedData.ts';
import { GlobalStateSnapshot } from '../types/manhwa.ts';

const DB_KV_KEY = 'promiseme:global_state_v1';
const MEDIA_KV_PREFIX = 'promiseme:media_v1:';
const MAX_KV_MEDIA_BYTES = 750 * 1024;

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME
  );
}

export function resolveDataPaths(): {
  dataDir: string;
  mediaDir: string;
  dbFile: string;
} {
  const dataDir = isServerlessRuntime()
    ? path.join(os.tmpdir(), 'promiseme-data')
    : path.resolve(process.cwd(), '.data');
  return {
    dataDir,
    mediaDir: path.join(dataDir, 'media'),
    dbFile: path.join(dataDir, 'promiseme-db.json'),
  };
}

function getKvConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function kvGet(key: string): Promise<string | null> {
  const cfg = getKvConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    return typeof data.result === 'string' ? data.result : null;
  } catch {
    return null;
  }
}

async function kvSet(key: string, value: string): Promise<void> {
  const cfg = getKvConfig();
  if (!cfg) return;
  try {
    await fetch(`${cfg.url}/set/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(value),
    });
  } catch {
    // non-fatal KV fallback
  }
}

export function createInitialState(): GlobalStateSnapshot {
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

function mergeParsedState(
  parsed: Partial<GlobalStateSnapshot>
): GlobalStateSnapshot {
  const base = createInitialState();
  return {
    seriesList: Array.isArray(parsed.seriesList)
      ? parsed.seriesList
      : base.seriesList,
    characters: Array.isArray(parsed.characters)
      ? parsed.characters
      : base.characters,
    voices: Array.isArray(parsed.voices) ? parsed.voices : base.voices,
    redditPosts: Array.isArray(parsed.redditPosts)
      ? parsed.redditPosts
      : base.redditPosts,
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

export class PromiseMeStateStore {
  private db: GlobalStateSnapshot;
  private hydratedFromRemote = false;
  private readonly paths = resolveDataPaths();

  constructor() {
    this.db = this.loadFromDiskOrSeed();
  }

  private ensureDirs(): void {
    try {
      fs.mkdirSync(this.paths.mediaDir, { recursive: true });
    } catch {
      // ignore if filesystem is read-only
    }
  }

  private loadFromDiskOrSeed(): GlobalStateSnapshot {
    this.ensureDirs();
    try {
      if (fs.existsSync(this.paths.dbFile)) {
        const raw = fs.readFileSync(this.paths.dbFile, 'utf8');
        return mergeParsedState(JSON.parse(raw) as Partial<GlobalStateSnapshot>);
      }
    } catch (err) {
      console.error('Failed to read local state file, using seed state:', err);
    }
    const seeded = createInitialState();
    this.writeDiskSafe(seeded);
    return seeded;
  }

  private writeDiskSafe(state: GlobalStateSnapshot): void {
    this.ensureDirs();
    try {
      const tmpFile = `${this.paths.dbFile}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmpFile, this.paths.dbFile);
    } catch {
      // non-fatal on ephemeral/read-only filesystems
    }
  }

  async ensureLoaded(): Promise<GlobalStateSnapshot> {
    if (!this.hydratedFromRemote && getKvConfig()) {
      this.hydratedFromRemote = true;
      const remoteRaw = await kvGet(DB_KV_KEY);
      if (remoteRaw) {
        try {
          this.db = mergeParsedState(
            JSON.parse(remoteRaw) as Partial<GlobalStateSnapshot>
          );
          this.writeDiskSafe(this.db);
        } catch {
          // keep local/seed state if KV JSON is corrupt
        }
      }
    }
    return this.db;
  }

  getStateSync(): GlobalStateSnapshot {
    return this.db;
  }

  async save(): Promise<void> {
    this.db.updatedAt = new Date().toISOString();
    this.writeDiskSafe(this.db);
    if (getKvConfig()) {
      await kvSet(DB_KV_KEY, JSON.stringify(this.db));
    }
  }

  async saveMedia(
    id: string,
    buf: Buffer,
    mimeType: string
  ): Promise<void> {
    this.ensureDirs();
    const binPath = path.join(this.paths.mediaDir, id);
    const metaPath = path.join(this.paths.mediaDir, `${id}.json`);
    try {
      fs.writeFileSync(binPath, buf);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({
          id,
          mimeType,
          size: buf.length,
          createdAt: new Date().toISOString(),
        }),
        'utf8'
      );
    } catch {
      // non-fatal if disk write fails
    }

    if (getKvConfig() && buf.length <= MAX_KV_MEDIA_BYTES) {
      await kvSet(
        `${MEDIA_KV_PREFIX}${id}`,
        JSON.stringify({
          mimeType,
          dataBase64: buf.toString('base64'),
        })
      );
    }
  }

  async loadMedia(
    id: string
  ): Promise<{ buffer: Buffer; mimeType: string; filePath?: string } | null> {
    const binPath = path.join(this.paths.mediaDir, id);
    const metaPath = path.join(this.paths.mediaDir, `${id}.json`);

    if (fs.existsSync(binPath)) {
      let mimeType = 'application/octet-stream';
      try {
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
            mimeType?: string;
          };
          if (meta.mimeType) mimeType = meta.mimeType;
        }
      } catch {
        // default mime
      }
      return {
        buffer: fs.readFileSync(binPath),
        mimeType,
        filePath: binPath,
      };
    }

    if (getKvConfig()) {
      const raw = await kvGet(`${MEDIA_KV_PREFIX}${id}`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as {
            mimeType?: string;
            dataBase64?: string;
          };
          if (parsed.dataBase64) {
            const buffer = Buffer.from(parsed.dataBase64, 'base64');
            const mimeType = parsed.mimeType || 'application/octet-stream';
            // warm local /tmp cache
            try {
              this.ensureDirs();
              fs.writeFileSync(binPath, buffer);
              fs.writeFileSync(
                metaPath,
                JSON.stringify({ id, mimeType, size: buffer.length }),
                'utf8'
              );
            } catch {
              // ignore cache warm failure
            }
            return { buffer, mimeType };
          }
        } catch {
          // ignore malformed KV entry
        }
      }
    }

    return null;
  }
}
