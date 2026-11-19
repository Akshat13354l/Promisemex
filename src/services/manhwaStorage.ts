import {
  AboutProfile,
  AiMessage,
  CommunityChatMsg,
  EpisodeComment,
  ManhwaCharacter,
  ManhwaSeries,
  RedditPost,
  VoiceTrack,
  VoteDirection,
} from '../types/manhwa';
import {
  SEED_ABOUT,
  SEED_AI_MESSAGES,
  SEED_CHARACTERS,
  SEED_EPISODE_COMMENTS,
  SEED_LIVE_CHAT,
  SEED_REDDIT_POSTS,
  SEED_SERIES,
  SEED_VOICES,
} from '../data/seedData';

export {
  SEED_ABOUT,
  SEED_AI_MESSAGES,
  SEED_CHARACTERS,
  SEED_EPISODE_COMMENTS,
  SEED_LIVE_CHAT,
  SEED_REDDIT_POSTS,
  SEED_SERIES,
  SEED_VOICES,
};

const STORAGE_KEYS = {
  SERIES: 'promiseme_series_v1',
  CHARACTERS: 'promiseme_characters_v1',
  VOICES: 'promiseme_voices_v1',
  REDDIT_POSTS: 'promiseme_reddit_posts_v1',
  CHAT_MESSAGES: 'promiseme_live_chat_v1',
  EPISODE_COMMENTS: 'promiseme_episode_comments_v1',
  AI_MESSAGES: 'promiseme_ai_messages_v1',
  ABOUT: 'promiseme_about_v1',
  READER_HANDLE: 'promiseme_reader_handle_v1',
  LOCAL_VOTES: 'promiseme_local_votes_v1',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage limits
  }
}

export function loadSeries(): ManhwaSeries[] {
  return readStorage<ManhwaSeries[]>(STORAGE_KEYS.SERIES, SEED_SERIES);
}
export function persistSeries(val: ManhwaSeries[]): void {
  writeStorage(STORAGE_KEYS.SERIES, val);
}

export function loadCharacters(): ManhwaCharacter[] {
  return readStorage<ManhwaCharacter[]>(STORAGE_KEYS.CHARACTERS, SEED_CHARACTERS);
}
export function persistCharacters(val: ManhwaCharacter[]): void {
  writeStorage(STORAGE_KEYS.CHARACTERS, val);
}

export function loadVoices(): VoiceTrack[] {
  return readStorage<VoiceTrack[]>(STORAGE_KEYS.VOICES, SEED_VOICES);
}
export function persistVoices(val: VoiceTrack[]): void {
  writeStorage(STORAGE_KEYS.VOICES, val);
}

export function loadRedditPosts(): RedditPost[] {
  return readStorage<RedditPost[]>(STORAGE_KEYS.REDDIT_POSTS, SEED_REDDIT_POSTS);
}
export function persistRedditPosts(val: RedditPost[]): void {
  writeStorage(STORAGE_KEYS.REDDIT_POSTS, val);
}

export function loadLiveChat(): CommunityChatMsg[] {
  return readStorage<CommunityChatMsg[]>(STORAGE_KEYS.CHAT_MESSAGES, SEED_LIVE_CHAT);
}
export function persistLiveChat(val: CommunityChatMsg[]): void {
  writeStorage(STORAGE_KEYS.CHAT_MESSAGES, val);
}

export function loadEpisodeComments(): EpisodeComment[] {
  return readStorage<EpisodeComment[]>(
    STORAGE_KEYS.EPISODE_COMMENTS,
    SEED_EPISODE_COMMENTS
  );
}
export function persistEpisodeComments(val: EpisodeComment[]): void {
  writeStorage(STORAGE_KEYS.EPISODE_COMMENTS, val);
}

export function loadAiMessages(): AiMessage[] {
  return readStorage<AiMessage[]>(STORAGE_KEYS.AI_MESSAGES, SEED_AI_MESSAGES);
}
export function persistAiMessages(val: AiMessage[]): void {
  writeStorage(STORAGE_KEYS.AI_MESSAGES, val);
}

export function loadAboutProfile(): AboutProfile {
  return readStorage<AboutProfile>(STORAGE_KEYS.ABOUT, SEED_ABOUT);
}
export function persistAboutProfile(val: AboutProfile): void {
  writeStorage(STORAGE_KEYS.ABOUT, val);
}

export function loadReaderHandle(): string {
  return readStorage<string>(STORAGE_KEYS.READER_HANDLE, 'u/manhwa_fan');
}
export function persistReaderHandle(val: string): void {
  writeStorage(STORAGE_KEYS.READER_HANDLE, val);
}

export function loadLocalVoteMap(): Record<string, VoteDirection> {
  return readStorage<Record<string, VoteDirection>>(STORAGE_KEYS.LOCAL_VOTES, {});
}
export function persistLocalVoteMap(val: Record<string, VoteDirection>): void {
  writeStorage(STORAGE_KEYS.LOCAL_VOTES, val);
}
