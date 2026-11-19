export type ManhwaGenre =
  | 'Action'
  | 'Romance'
  | 'Fantasy'
  | 'Sci-Fi'
  | 'Drama'
  | 'Thriller'
  | 'Slice of Life';

export type EpisodeFormat = 'images' | 'pdf';

export interface ManhwaEpisode {
  id: string;
  seriesId: string;
  number: number;
  title: string;
  format: EpisodeFormat;
  /** Media IDs stored in IndexedDB or direct static asset URLs */
  pageImageRefs: string[];
  /** Media ID in IndexedDB or URL for PDF episodes */
  pdfRef?: string;
  pdfFileName?: string;
  voiceTrackId?: string;
  likes: number;
  publishedAt: string;
}

export interface ManhwaSeries {
  id: string;
  title: string;
  creator: string;
  genre: ManhwaGenre;
  synopsis: string;
  coverRef: string;
  updateDay: string;
  views: number;
  likes: number;
  featured?: boolean;
  episodes: ManhwaEpisode[];
}

export type VoiceSourceType = 'upload' | 'recorded' | 'tts';

export interface VoiceTrack {
  id: string;
  title: string;
  speaker: string;
  mood: string;
  sourceType: VoiceSourceType;
  /** IndexedDB media key for uploaded/recorded audio */
  audioRef?: string;
  /** Spoken text for TTS voice cues */
  ttsText?: string;
  ttsRate?: number;
  ttsPitch?: number;
  linkedSeriesId?: string;
  linkedEpisodeTitle?: string;
  durationSec?: number;
  createdAt: string;
}

export type RedditChannel =
  | 'r/promiseme'
  | 'r/manhwa-uploads'
  | 'r/art-feedback'
  | 'r/voice-acting'
  | 'r/spoilers-chat';

export type VoteDirection = -1 | 0 | 1;

export interface RedditComment {
  id: string;
  author: string;
  body: string;
  score: number;
  userVote: VoteDirection;
  createdAt: string;
  replies: RedditComment[];
}

export interface RedditPost {
  id: string;
  channel: RedditChannel;
  author: string;
  title: string;
  body: string;
  imageRef?: string;
  score: number;
  userVote: VoteDirection;
  createdAt: string;
  comments: RedditComment[];
}

export interface CommunityChatMsg {
  id: string;
  channel: RedditChannel;
  author: string;
  text: string;
  createdAt: string;
}

export type SocialPlatform =
  | 'Instagram'
  | 'YouTube'
  | 'X / Twitter'
  | 'Discord'
  | 'TikTok'
  | 'Reddit'
  | 'Website';

export interface SocialHandle {
  id: string;
  platform: SocialPlatform;
  handle: string;
  url: string;
  label?: string;
}

export interface AboutProfile {
  siteTitle: string;
  headline: string;
  story: string;
  founderName: string;
  founderRole: string;
  founderAvatarRef: string;
  socialHandles: SocialHandle[];
}

export interface ManhwaCharacter {
  id: string;
  seriesId: string;
  name: string;
  role: string;
  avatarRef?: string;
  height: string;
  weight: string;
  powerLevel: string;
  description: string;
  backstory: string;
  createdAt: string;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  matchedSeriesIds?: string[];
  source?: 'gemini' | 'local-finder' | 'error';
  createdAt: string;
}

export type PlatformSection =
  | 'originals'
  | 'reader'
  | 'upload'
  | 'characters'
  | 'voices'
  | 'community'
  | 'ask-ai'
  | 'about';

