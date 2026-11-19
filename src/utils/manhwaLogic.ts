import {
  EpisodeFormat,
  ManhwaCharacter,
  ManhwaEpisode,
  ManhwaGenre,
  ManhwaSeries,
  RedditChannel,
  RedditComment,
  RedditPost,
  SocialPlatform,
  VoteDirection,
} from '../types/manhwa';

export const MANHWA_GENRES: ManhwaGenre[] = [
  'Action',
  'Romance',
  'Fantasy',
  'Sci-Fi',
  'Drama',
  'Thriller',
  'Slice of Life',
];

export const REDDIT_CHANNELS: RedditChannel[] = [
  'r/promiseme',
  'r/manhwa-uploads',
  'r/art-feedback',
  'r/voice-acting',
  'r/spoilers-chat',
];

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'Instagram',
  'YouTube',
  'X / Twitter',
  'Discord',
  'TikTok',
  'Reddit',
  'Website',
];

export function filterSeries(
  seriesList: ManhwaSeries[],
  genre: 'All' | ManhwaGenre,
  query: string
): ManhwaSeries[] {
  const q = query.trim().toLowerCase();
  return seriesList.filter((item) => {
    if (genre !== 'All' && item.genre !== genre) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.creator.toLowerCase().includes(q) ||
      item.genre.toLowerCase().includes(q) ||
      item.synopsis.toLowerCase().includes(q)
    );
  });
}

export function filterCharacters(
  characters: ManhwaCharacter[],
  seriesId: 'all' | string,
  query = ''
): ManhwaCharacter[] {
  const q = query.trim().toLowerCase();
  return characters.filter((c) => {
    if (seriesId !== 'all' && c.seriesId !== seriesId) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.powerLevel.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.backstory.toLowerCase().includes(q)
    );
  });
}

export function validateCharacterInput(input: {
  seriesId: string;
  name: string;
  height: string;
  weight: string;
  powerLevel: string;
  description: string;
  backstory: string;
}): { valid: boolean; error?: string } {
  if (!input.seriesId.trim()) {
    return { valid: false, error: 'Please select which Manhwa this character belongs to.' };
  }
  if (!input.name.trim() || input.name.trim().length < 2) {
    return { valid: false, error: 'Character name must be at least 2 characters.' };
  }
  if (!input.height.trim()) {
    return { valid: false, error: 'Height is required (e.g. 182 cm).' };
  }
  if (!input.weight.trim()) {
    return { valid: false, error: 'Weight is required (e.g. 74 kg).' };
  }
  if (!input.powerLevel.trim()) {
    return { valid: false, error: 'Power level is required (e.g. S-Rank · 9,400).' };
  }
  if (!input.description.trim() || input.description.trim().length < 5) {
    return { valid: false, error: 'Description must be at least 5 characters.' };
  }
  if (!input.backstory.trim() || input.backstory.trim().length < 8) {
    return { valid: false, error: 'Backstory must be at least 8 characters.' };
  }
  return { valid: true };
}

export function buildCatalogContextSummary(
  seriesList: ManhwaSeries[],
  characters: ManhwaCharacter[]
): string {
  const seriesLines = seriesList.map((s) => {
    const formats = Array.from(new Set(s.episodes.map((e) => e.format.toUpperCase()))).join(', ');
    const chars = characters
      .filter((c) => c.seriesId === s.id)
      .map((c) => `${c.name} (${c.role}, Height: ${c.height}, Weight: ${c.weight}, Power: ${c.powerLevel})`)
      .join('; ');
    return `- "${s.title}" by ${s.creator} [Genre: ${s.genre}, Episodes: ${s.episodes.length}, Formats: ${formats || 'IMAGES'}]\n  Synopsis: ${s.synopsis}${chars ? `\n  Characters: ${chars}` : ''}`;
  });
  return seriesLines.join('\n');
}

export function extractMentionedSeriesIds(
  text: string,
  seriesList: ManhwaSeries[]
): string[] {
  const lower = text.toLowerCase();
  return seriesList
    .filter((s) => lower.includes(s.title.toLowerCase()))
    .map((s) => s.id);
}

export function findManhwaMatchesAndAnswer(
  query: string,
  seriesList: ManhwaSeries[],
  characters: ManhwaCharacter[]
): { reply: string; matchedSeriesIds: string[] } {
  const q = query.trim().toLowerCase();

  // Platform how-to / basic troubleshooting support
  if (q.includes('pdf') || (q.includes('upload') && (q.includes('kaise') || q.includes('how') || q.includes('format')))) {
    return {
      reply:
        'To upload your Manhwa in PDF or high-resolution images:\n1. Click "Upload" in the top bar.\n2. Fill in your Manhwa Title, Creator Name, Cover Art, and Episode Title.\n3. Select "PDF Manhwa Format (.pdf)" to upload a full chapter PDF, or "High-Graphics Images" to stack PNG/JPG/WEBP strips.\n4. Click "Publish Manhwa Series" — it opens immediately in the Reader with zero verification.',
      matchedSeriesIds: [],
    };
  }

  if (q.includes('character') || q.includes('height') || q.includes('weight') || q.includes('power') || q.includes('backstory')) {
    const matchedChar = characters.find(
      (c) =>
        q.includes(c.name.toLowerCase()) ||
        c.backstory.toLowerCase().includes(q)
    );
    if (matchedChar) {
      const parent = seriesList.find((s) => s.id === matchedChar.seriesId);
      return {
        reply: `${matchedChar.name} (${matchedChar.role}${parent ? ` in ${parent.title}` : ''})\n• Height: ${matchedChar.height} · Weight: ${matchedChar.weight} · Power Level: ${matchedChar.powerLevel}\n• Description: ${matchedChar.description}\n• Backstory: ${matchedChar.backstory}`,
        matchedSeriesIds: parent ? [parent.id] : [],
      };
    }
    return {
      reply:
        'Open the "Characters" tab in the top navigation bar. Pick any Manhwa (including your uploaded series), click "Add Character", and fill in Height, Weight, Power Level, Description, Backstory, and an optional portrait image.',
      matchedSeriesIds: [],
    };
  }

  if (q.includes('voice') || q.includes('audio') || q.includes('dub') || q.includes('mic')) {
    return {
      reply:
        'In the "Voices" tab, you can upload MP3/WAV/OGG/M4A files, record directly with your browser mic, or build custom speech cues and link them to any Manhwa episode so readers can listen inside the Reader.',
      matchedSeriesIds: [],
    };
  }

  if (q.includes('color') || q.includes('theme') || q.includes('dark') || q.includes('rang')) {
    return {
      reply:
        'Click "Colors" in the top bar to open the Theme & Color Studio. You can switch between Light, Dark, and System mode, pick a curated Webtoon/Manga palette, or enter any custom HEX color.',
      matchedSeriesIds: [],
    };
  }

  if (q.includes('reddit') || q.includes('chat') || q.includes('community') || q.includes('verif')) {
    return {
      reply:
        'Visit the "Community" tab for Reddit-style threads (upvotes, downvotes, nested replies) and Live Chat channels. No email or OTP verification is needed — you can change your handle anytime.',
      matchedSeriesIds: [],
    };
  }

  // Catalog search: score series by keyword overlap across title, genre, synopsis, creator, and character names
  const tokens = q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored = seriesList
    .map((s) => {
      const charText = characters
        .filter((c) => c.seriesId === s.id)
        .map((c) => `${c.name} ${c.role} ${c.powerLevel} ${c.description}`)
        .join(' ');
      const haystack =
        `${s.title} ${s.genre} ${s.creator} ${s.synopsis} ${charText}`.toLowerCase();
      let hits = 0;
      for (const t of tokens) {
        if (haystack.includes(t)) hits += 1;
      }
      if (q.includes(s.genre.toLowerCase())) hits += 3;
      if (q.includes(s.title.toLowerCase())) hits += 5;
      return { series: s, hits };
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  if (scored.length > 0) {
    const top = scored.slice(0, 3).map((x) => x.series);
    const listText = top
      .map(
        (s) =>
          `• ${s.title} (${s.genre} · By ${s.creator} · ${s.episodes.length} Ep): ${s.synopsis}`
      )
      .join('\n');
    return {
      reply: `Here is what I found in your promiseme.com library:\n\n${listText}\n\nClick any card below to jump straight into the Reader or view its Characters.`,
      matchedSeriesIds: top.map((s) => s.id),
    };
  }

  // Broad fallback showing available titles
  const allTitles = seriesList
    .slice(0, 4)
    .map((s) => `• ${s.title} (${s.genre} · ${s.episodes.length} Ep)`)
    .join('\n');
  return {
    reply: `Here are the Manhwas currently on promiseme.com:\n\n${allTitles}\n\nYou can ask me to find a specific genre (Fantasy, Romance, Sci-Fi, Action), inspect a character's power/backstory, or ask how to upload PDF chapters, voices, or social handles.`,
    matchedSeriesIds: seriesList.slice(0, 3).map((s) => s.id),
  };
}

export type RedditSortMode = 'hot' | 'new' | 'top';

export function countTotalComments(comments: RedditComment[]): number {
  let total = 0;
  for (const c of comments) {
    total += 1 + countTotalComments(c.replies);
  }
  return total;
}

export function sortRedditPosts(
  posts: RedditPost[],
  sortMode: RedditSortMode,
  channel: 'all' | RedditChannel,
  query = ''
): RedditPost[] {
  const q = query.trim().toLowerCase();
  const filtered = posts.filter((p) => {
    if (channel !== 'all' && p.channel !== channel) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.body.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    if (sortMode === 'top') {
      return b.score - a.score;
    }
    if (sortMode === 'new') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    // Hot: score + comment engagement weighted
    const hotA = a.score + countTotalComments(a.comments) * 2;
    const hotB = b.score + countTotalComments(b.comments) * 2;
    return hotB - hotA;
  });
}

export function applyVote(
  currentScore: number,
  currentVote: VoteDirection,
  clickedDirection: 1 | -1
): { score: number; userVote: VoteDirection } {
  const nextVote: VoteDirection =
    currentVote === clickedDirection ? 0 : clickedDirection;
  const delta = nextVote - currentVote;
  return {
    score: currentScore + delta,
    userVote: nextVote,
  };
}

export function insertNestedReply(
  comments: RedditComment[],
  parentCommentId: string,
  newReply: RedditComment
): RedditComment[] {
  return comments.map((comment) => {
    if (comment.id === parentCommentId) {
      return {
        ...comment,
        replies: [newReply, ...comment.replies],
      };
    }
    if (comment.replies.length > 0) {
      return {
        ...comment,
        replies: insertNestedReply(comment.replies, parentCommentId, newReply),
      };
    }
    return comment;
  });
}

export function updateCommentVote(
  comments: RedditComment[],
  commentId: string,
  direction: 1 | -1
): RedditComment[] {
  return comments.map((comment) => {
    if (comment.id === commentId) {
      const next = applyVote(comment.score, comment.userVote, direction);
      return { ...comment, ...next };
    }
    if (comment.replies.length > 0) {
      return {
        ...comment,
        replies: updateCommentVote(comment.replies, commentId, direction),
      };
    }
    return comment;
  });
}

export function validateEpisodeUpload(input: {
  title: string;
  format: EpisodeFormat;
  imageCount: number;
  hasPdf: boolean;
}): { valid: boolean; error?: string } {
  if (!input.title.trim() || input.title.trim().length < 2) {
    return { valid: false, error: 'Episode title must be at least 2 characters.' };
  }
  if (input.format === 'images' && input.imageCount === 0) {
    return {
      valid: false,
      error: 'Upload at least one high-resolution panel image (PNG, JPG, or WEBP).',
    };
  }
  if (input.format === 'pdf' && !input.hasPdf) {
    return {
      valid: false,
      error: 'Select a PDF file (.pdf) for PDF-format manhwa chapters.',
    };
  }
  return { valid: true };
}

export function validateSocialHandle(input: {
  platform: SocialPlatform;
  handle: string;
  url: string;
}): { valid: boolean; normalizedUrl: string; error?: string } {
  const handle = input.handle.trim();
  const rawUrl = input.url.trim();
  if (!handle) {
    return { valid: false, normalizedUrl: '', error: 'Handle or username is required.' };
  }
  if (!rawUrl) {
    return { valid: false, normalizedUrl: '', error: 'Profile URL is required.' };
  }
  const normalizedUrl =
    /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  try {
    const parsed = new URL(normalizedUrl);
    if (!parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Enter a valid domain URL (e.g. https://instagram.com/yourhandle).',
      };
    }
    return { valid: true, normalizedUrl };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Please enter a valid profile URL.',
    };
  }
}

export function upsertById<T extends { id: string }>(
  list: T[],
  item: T,
  prepend = true
): T[] {
  const exists = list.some((entry) => entry.id === item.id);
  if (exists) {
    return list.map((entry) => (entry.id === item.id ? item : entry));
  }
  return prepend ? [item, ...list] : [...list, item];
}

export function mergeEpisodeIntoSeries(
  seriesList: ManhwaSeries[],
  seriesId: string,
  episode: ManhwaEpisode
): ManhwaSeries[] {
  return seriesList.map((series) => {
    if (series.id !== seriesId) return series;
    return {
      ...series,
      episodes: upsertById(series.episodes, episode, false),
    };
  });
}

function applyVotesToCommentTree(
  comments: RedditComment[],
  localVoteMap: Record<string, VoteDirection>
): RedditComment[] {
  return comments.map((comment) => ({
    ...comment,
    userVote: localVoteMap[comment.id] ?? 0,
    replies: applyVotesToCommentTree(comment.replies, localVoteMap),
  }));
}

export function applyLocalVotesToPosts(
  posts: RedditPost[],
  localVoteMap: Record<string, VoteDirection>
): RedditPost[] {
  return posts.map((post) => ({
    ...post,
    userVote: localVoteMap[post.id] ?? 0,
    comments: applyVotesToCommentTree(post.comments, localVoteMap),
  }));
}

export type SyncTransportMode = 'websocket' | 'polling' | 'offline';

export function resolveSyncTransport(
  health: { ok?: boolean; syncEnabled?: boolean; wsEnabled?: boolean } | null
): SyncTransportMode {
  if (!health || !health.ok || !health.syncEnabled) {
    return 'offline';
  }
  return health.wsEnabled ? 'websocket' : 'polling';
}

export function normalizeVercelApiUrl(rawUrl?: string): string {
  const url = (rawUrl || '/api').trim();
  if (!url.startsWith('/api')) {
    return url.startsWith('/') ? `/api${url}` : `/api/${url}`;
  }
  return url;
}

