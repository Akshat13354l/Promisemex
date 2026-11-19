import {
  AboutProfile,
  AiMessage,
  CommunityChatMsg,
  ManhwaCharacter,
  ManhwaSeries,
  RedditPost,
  VoiceTrack,
} from '../types/manhwa';

const STORAGE_KEYS = {
  SERIES: 'promiseme_series_v1',
  CHARACTERS: 'promiseme_characters_v1',
  VOICES: 'promiseme_voices_v1',
  REDDIT_POSTS: 'promiseme_reddit_posts_v1',
  CHAT_MESSAGES: 'promiseme_live_chat_v1',
  AI_MESSAGES: 'promiseme_ai_messages_v1',
  ABOUT: 'promiseme_about_v1',
  READER_HANDLE: 'promiseme_reader_handle_v1',
} as const;

export const SEED_SERIES: ManhwaSeries[] = [
  {
    id: 'series_eclipse',
    title: 'Eclipse Sovereign',
    creator: 'Kaelen Studio',
    genre: 'Fantasy',
    synopsis:
      'After the twin moons fracture above Neo-Silla, an exiled blade-smith inherits emerald spirit steel and climbs the Obsidian Spire to reclaim his clan.',
    coverRef: '/src/assets/images/manhwa_cover_eclipse_1795102542452.jpg',
    updateDay: 'MON',
    views: 482900,
    likes: 41200,
    featured: true,
    episodes: [
      {
        id: 'ep_eclipse_1',
        seriesId: 'series_eclipse',
        number: 1,
        title: 'Episode 1: Rain Over Sector Nine',
        format: 'images',
        pageImageRefs: [
          '/src/assets/images/manhwa_panel_sample_1795102542886.jpg',
          '/src/assets/images/manhwa_cover_eclipse_1795102542452.jpg',
        ],
        voiceTrackId: 'voice_seed_1',
        likes: 6840,
        publishedAt: '2026-11-14T09:00:00.000Z',
      },
      {
        id: 'ep_eclipse_2',
        seriesId: 'series_eclipse',
        number: 2,
        title: 'Episode 2: The Emerald Oath',
        format: 'images',
        pageImageRefs: [
          '/src/assets/images/manhwa_panel_sample_1795102542886.jpg',
        ],
        likes: 5120,
        publishedAt: '2026-11-18T09:00:00.000Z',
      },
    ],
  },
  {
    id: 'series_seoul',
    title: 'Seoul Station 04',
    creator: 'Minji & Han',
    genre: 'Romance',
    synopsis:
      'Every April at Platform 3, two illustrators trading anonymous sketchbook pages discover they have been sitting across from each other on the morning express.',
    coverRef: '/src/assets/images/manhwa_cover_velvet_1795102542673.jpg',
    updateDay: 'WED',
    views: 319400,
    likes: 33800,
    featured: true,
    episodes: [
      {
        id: 'ep_seoul_1',
        seriesId: 'series_seoul',
        number: 1,
        title: 'Episode 1: Cherry Blossoms at 7:45 AM',
        format: 'images',
        pageImageRefs: [
          '/src/assets/images/manhwa_cover_velvet_1795102542673.jpg',
          '/src/assets/images/manhwa_panel_sample_1795102542886.jpg',
        ],
        voiceTrackId: 'voice_seed_2',
        likes: 4920,
        publishedAt: '2026-11-15T09:00:00.000Z',
      },
    ],
  },
  {
    id: 'series_protocol',
    title: 'Skyline Runner',
    creator: 'Vektor Ink',
    genre: 'Sci-Fi',
    synopsis:
      'In a vertical megacity where rooftops are highways, high-altitude courier Sera carries encrypted memories across corporate sky-bridges.',
    coverRef: '/src/assets/images/manhwa_cover_protocol_1795102542457.jpg',
    updateDay: 'FRI',
    views: 274100,
    likes: 24900,
    featured: true,
    episodes: [
      {
        id: 'ep_protocol_1',
        seriesId: 'series_protocol',
        number: 1,
        title: 'Episode 1: Skybridge Drop',
        format: 'images',
        pageImageRefs: [
          '/src/assets/images/manhwa_cover_protocol_1795102542457.jpg',
          '/src/assets/images/manhwa_panel_sample_1795102542886.jpg',
        ],
        likes: 3410,
        publishedAt: '2026-11-16T09:00:00.000Z',
      },
    ],
  },
];

export const SEED_CHARACTERS: ManhwaCharacter[] = [
  {
    id: 'char_kaelen',
    seriesId: 'series_eclipse',
    name: 'Kaelen Vance',
    role: 'Protagonist · Exiled Blade-Smith',
    avatarRef: '/src/assets/images/manhwa_cover_eclipse_1795102542452.jpg',
    height: '183 cm (6\'0")',
    weight: '76 kg (168 lbs)',
    powerLevel: 'S-Rank · 9,450 Aura',
    description:
      'Silver-haired swordsman clad in rain-forged obsidian armor, wielding twin emerald spirit blades capable of cleaving steel barriers.',
    backstory:
      'Born as heir to the Neo-Silla forge guild, Kaelen was framed for fracturing the Twin Moons. After seven years surviving Sector Nine, he unlocked the Emerald Oath technique to ascend the Obsidian Spire.',
    createdAt: '2026-11-17T08:00:00.000Z',
  },
  {
    id: 'char_minji',
    seriesId: 'series_seoul',
    name: 'Minji Seo',
    role: 'Lead Character · Ink Illustrator',
    avatarRef: '/src/assets/images/manhwa_cover_velvet_1795102542673.jpg',
    height: '165 cm (5\'5")',
    weight: '53 kg (117 lbs)',
    powerLevel: 'Artisan Tier · 88 Sync',
    description:
      'Warm-hearted webcomic artist carrying a worn leather sketchbook and fountain pen on every 7:45 AM express commute.',
    backstory:
      'After losing confidence following her first serialized comic cancellation, Minji began leaving anonymous character sketches at Platform 3—never expecting someone to draw replies onto the very next page.',
    createdAt: '2026-11-17T09:00:00.000Z',
  },
  {
    id: 'char_sera',
    seriesId: 'series_protocol',
    name: 'Sera Jin',
    role: 'Protagonist · Rooftop Courier',
    avatarRef: '/src/assets/images/manhwa_cover_protocol_1795102542457.jpg',
    height: '174 cm (5\'8")',
    weight: '61 kg (134 lbs)',
    powerLevel: 'A-Rank · 7,820 Kinetic',
    description:
      'High-altitude parkour runner equipped with carbon-weave grapple boots and encrypted memory capsules.',
    backstory:
      'Raised on the upper solar decks above Neo-Busan, Sera took up contraband data running to buy back her younger brother\'s erased civic registry from Helios Corp.',
    createdAt: '2026-11-17T10:00:00.000Z',
  },
];

export const SEED_VOICES: VoiceTrack[] = [
  {
    id: 'voice_seed_1',
    title: 'Prologue Narration — Rain Over Sector Nine',
    speaker: 'Narrator (Deep Dramatic)',
    mood: 'Cinematic',
    sourceType: 'tts',
    ttsText:
      'The rain never washed Sector Nine clean. Beneath the emerald spire, the blade remembered every vow spoken in the dark.',
    ttsRate: 0.95,
    ttsPitch: 0.85,
    linkedSeriesId: 'series_eclipse',
    linkedEpisodeTitle: 'Episode 1: Rain Over Sector Nine',
    durationSec: 12,
    createdAt: '2026-11-17T12:00:00.000Z',
  },
  {
    id: 'voice_seed_2',
    title: 'Platform 3 Monologue — Morning Express',
    speaker: 'Soo-jin (Warm Lead)',
    mood: 'Warm & Soft',
    sourceType: 'tts',
    ttsText:
      'If you leave a sketch on the bench before seven forty-five, I promise I will recognize your linework anywhere in Seoul.',
    ttsRate: 1.0,
    ttsPitch: 1.15,
    linkedSeriesId: 'series_seoul',
    linkedEpisodeTitle: 'Episode 1: Cherry Blossoms at 7:45 AM',
    durationSec: 10,
    createdAt: '2026-11-18T10:00:00.000Z',
  },
];

export const SEED_REDDIT_POSTS: RedditPost[] = [
  {
    id: 'post_1',
    channel: 'r/promiseme',
    author: 'u/kaelen_art',
    title: 'Uploaded Eclipse Sovereign Ep. 1 in ultra-high resolution — plus full voice narration!',
    body: 'Just published the full vertical strip on promiseme.com with the Prologue voice track attached. You can read directly or drop your own fan voiceover in the Voices tab. No account verification needed to jump in and discuss!',
    score: 148,
    userVote: 0,
    createdAt: '2026-11-18T18:30:00.000Z',
    comments: [
      {
        id: 'com_1',
        author: 'u/panel_hunter',
        body: 'The lighting on the rooftop sword panel is crazy crisp. Also tested uploading a PDF chapter and it opened right inside the reader!',
        score: 34,
        userVote: 0,
        createdAt: '2026-11-18T19:10:00.000Z',
        replies: [
          {
            id: 'com_2',
            author: 'u/kaelen_art',
            body: 'Glad it rendered cleanly! Next chapter drops Friday with dual character voice cues.',
            score: 19,
            userVote: 0,
            createdAt: '2026-11-18T19:45:00.000Z',
            replies: [],
          },
        ],
      },
      {
        id: 'com_3',
        author: 'u/va_marcus',
        body: 'Recorded an alternate gritty voice take in the Voices section—let me know what you think!',
        score: 14,
        userVote: 0,
        createdAt: '2026-11-19T02:15:00.000Z',
        replies: [],
      },
    ],
  },
  {
    id: 'post_2',
    channel: 'r/manhwa-uploads',
    author: 'u/ink_architect',
    title: 'Tip for creators: Uploading PDF vs PNG/WEBP vertical strips',
    body: 'If your manhwa is exported as a high-res PDF booklet, choose PDF format in Upload Manhwa. For classic seamless Webtoon vertical scrolling, select High-Graphics Images and stack your strips in order.',
    score: 89,
    userVote: 0,
    createdAt: '2026-11-19T04:00:00.000Z',
    comments: [],
  },
];

export const SEED_LIVE_CHAT: CommunityChatMsg[] = [
  {
    id: 'chat_1',
    channel: 'r/promiseme',
    author: 'u/kaelen_art',
    text: 'Welcome to the live reader lounge! Drop feedback on chapters or share your custom voices.',
    createdAt: '2026-11-19T06:30:00.000Z',
  },
  {
    id: 'chat_2',
    channel: 'r/promiseme',
    author: 'u/sakura_ink',
    text: 'Love that no email verification is needed here—just read and chat right away.',
    createdAt: '2026-11-19T06:45:00.000Z',
  },
];

export const SEED_AI_MESSAGES: AiMessage[] = [
  {
    id: 'ai_welcome',
    role: 'assistant',
    content:
      'Namaste! I am PromiseMe AI — your single assistant for finding Manhwas, checking character stats/backstories, and solving basic site questions (PDF uploads, custom voices, theme colors, or Reddit lounge). What would you like to find or fix today?',
    matchedSeriesIds: ['series_eclipse', 'series_seoul'],
    source: 'local-finder',
    createdAt: '2026-11-19T07:00:00.000Z',
  },
];

export const SEED_ABOUT: AboutProfile = {
  siteTitle: 'promiseme.com',
  headline: 'Built for Independent Manhwa Creators, Voice Actors & Readers.',
  story:
    'promiseme.com is a high-graphics vertical comic and PDF manhwa publishing studio inspired by classic webtoon reading experiences. Creators can upload ultra-sharp panels or PDF chapters, showcase character profiles (height, weight, power level, backstory), attach custom character voices, connect through verification-free Reddit-style discussions, and share their official social media handles directly with fans.',
  founderName: 'promiseme Studio',
  founderRole: 'Creator & Platform Owner',
  founderAvatarRef: '/src/assets/images/manhwa_cover_eclipse_1795102542452.jpg',
  socialHandles: [
    {
      id: 'soc_1',
      platform: 'Instagram',
      handle: '@promiseme_manhwa',
      url: 'https://instagram.com/promiseme_manhwa',
      label: 'Daily panel previews & behind-the-scenes art',
    },
    {
      id: 'soc_2',
      platform: 'YouTube',
      handle: '@promisemeStudio',
      url: 'https://youtube.com/@promisemeStudio',
      label: 'Voiced manhwa episodes & speedpaints',
    },
    {
      id: 'soc_3',
      platform: 'Discord',
      handle: 'discord.gg/promiseme',
      url: 'https://discord.com',
      label: 'Reader lounge & voice actor auditions',
    },
  ],
};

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

