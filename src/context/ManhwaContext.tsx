import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AboutProfile,
  AiMessage,
  CommunityChatMsg,
  EpisodeComment,
  EpisodeFormat,
  ManhwaCharacter,
  ManhwaEpisode,
  ManhwaGenre,
  ManhwaSeries,
  PlatformSection,
  RedditChannel,
  RedditComment,
  RedditPost,
  SocialHandle,
  VoiceSourceType,
  VoiceTrack,
  VoteDirection,
} from '../types/manhwa';
import { ToastItem } from '../types';
import {
  loadAboutProfile,
  loadAiMessages,
  loadCharacters,
  loadEpisodeComments,
  loadLiveChat,
  loadLocalVoteMap,
  loadReaderHandle,
  loadRedditPosts,
  loadSeries,
  loadVoices,
  persistAboutProfile,
  persistAiMessages,
  persistCharacters,
  persistEpisodeComments,
  persistLiveChat,
  persistLocalVoteMap,
  persistReaderHandle,
  persistRedditPosts,
  persistSeries,
  persistVoices,
  SEED_AI_MESSAGES,
} from '../services/manhwaStorage';
import { saveMediaBlob } from '../services/mediaDb';
import {
  fetchGlobalState,
  postGlobalAction,
  subscribeGlobalSync,
} from '../services/manhwaSync';
import {
  applyLocalVotesToPosts,
  applyVote,
  buildCatalogContextSummary,
  extractMentionedSeriesIds,
  findManhwaMatchesAndAnswer,
  insertNestedReply,
  mergeEpisodeIntoSeries,
  updateCommentVote,
  upsertById,
} from '../utils/manhwaLogic';

function findCommentVote(
  comments: RedditComment[],
  commentId: string
): VoteDirection {
  for (const c of comments) {
    if (c.id === commentId) return c.userVote;
    if (c.replies.length > 0) {
      const nested = findCommentVote(c.replies, commentId);
      if (nested !== 0) return nested;
    }
  }
  return 0;
}

interface ManhwaContextValue {
  activeSection: PlatformSection;
  setActiveSection: (s: PlatformSection) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  readerHandle: string;
  setReaderHandle: (handle: string) => void;
  globalSyncConnected: boolean;
  onlineUsers: number;

  seriesList: ManhwaSeries[];
  selectedSeriesId: string;
  selectedEpisodeId: string;
  openSeries: (seriesId: string, episodeId?: string) => void;
  openEpisodeReader: (seriesId: string, episodeId: string) => void;
  createSeriesWithEpisode: (input: {
    title: string;
    creator: string;
    genre: ManhwaGenre;
    synopsis: string;
    coverFile: File | null;
    episodeTitle: string;
    format: EpisodeFormat;
    imageFiles: File[];
    pdfFile: File | null;
    voiceTrackId?: string;
  }) => Promise<void>;
  addEpisodeToSeries: (input: {
    seriesId: string;
    episodeTitle: string;
    format: EpisodeFormat;
    imageFiles: File[];
    pdfFile: File | null;
    voiceTrackId?: string;
  }) => Promise<void>;
  likeEpisode: (seriesId: string, episodeId: string) => void;
  likeSeries: (seriesId: string) => void;

  episodeComments: EpisodeComment[];
  addEpisodeComment: (seriesId: string, episodeId: string, body: string) => void;

  characters: ManhwaCharacter[];
  selectedCharacterSeriesId: 'all' | string;
  setSelectedCharacterSeriesId: (id: 'all' | string) => void;
  openCharactersForSeries: (seriesId: string) => void;
  addCharacter: (input: {
    seriesId: string;
    name: string;
    role: string;
    avatarFile?: File | null;
    height: string;
    weight: string;
    powerLevel: string;
    description: string;
    backstory: string;
  }) => Promise<ManhwaCharacter>;
  updateCharacter: (
    id: string,
    input: {
      seriesId: string;
      name: string;
      role: string;
      avatarFile?: File | null;
      height: string;
      weight: string;
      powerLevel: string;
      description: string;
      backstory: string;
    }
  ) => Promise<void>;
  deleteCharacter: (id: string) => void;

  voices: VoiceTrack[];
  addUploadedVoice: (input: {
    title: string;
    speaker: string;
    mood: string;
    file: File;
    sourceType: VoiceSourceType;
    linkedSeriesId?: string;
    linkedEpisodeTitle?: string;
  }) => Promise<VoiceTrack>;
  addTtsVoice: (input: {
    title: string;
    speaker: string;
    mood: string;
    ttsText: string;
    ttsRate: number;
    ttsPitch: number;
    linkedSeriesId?: string;
    linkedEpisodeTitle?: string;
  }) => VoiceTrack;
  deleteVoice: (id: string) => void;

  redditPosts: RedditPost[];
  createRedditPost: (input: {
    channel: RedditChannel;
    title: string;
    body: string;
    imageFile?: File | null;
  }) => Promise<void>;
  voteRedditPost: (postId: string, dir: 1 | -1) => void;
  addRedditComment: (postId: string, body: string, parentCommentId?: string) => void;
  voteRedditComment: (postId: string, commentId: string, dir: 1 | -1) => void;

  liveChatMessages: CommunityChatMsg[];
  sendLiveChatMessage: (channel: RedditChannel, text: string) => void;

  aiMessages: AiMessage[];
  aiSending: boolean;
  aiServerMode: 'gemini' | 'local-finder';
  sendAiQuestion: (prompt: string) => Promise<void>;
  searchLocalCatalog: (prompt: string) => void;
  clearAiHistory: () => void;

  aboutProfile: AboutProfile;
  updateAboutInfo: (patch: Partial<AboutProfile>) => void;
  updateFounderAvatar: (file: File) => Promise<void>;
  addSocialHandle: (handle: Omit<SocialHandle, 'id'>) => void;
  removeSocialHandle: (id: string) => void;

  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ManhwaContext = createContext<ManhwaContextValue | null>(null);

export function ManhwaProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<PlatformSection>('originals');
  const [searchQuery, setSearchQuery] = useState('');
  const [readerHandle, setReaderHandleState] = useState<string>(() =>
    loadReaderHandle()
  );
  const [globalSyncConnected, setGlobalSyncConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(1);

  const localVoteMapRef = useRef<Record<string, VoteDirection>>(loadLocalVoteMap());

  const [seriesList, setSeriesList] = useState<ManhwaSeries[]>(() => loadSeries());
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    () => loadSeries()[0]?.id || 'series_eclipse'
  );
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    () => loadSeries()[0]?.episodes[0]?.id || 'ep_eclipse_1'
  );

  const [episodeComments, setEpisodeComments] = useState<EpisodeComment[]>(() =>
    loadEpisodeComments()
  );

  const [characters, setCharacters] = useState<ManhwaCharacter[]>(() =>
    loadCharacters()
  );
  const [selectedCharacterSeriesId, setSelectedCharacterSeriesId] = useState<
    'all' | string
  >('all');

  const [voices, setVoices] = useState<VoiceTrack[]>(() => loadVoices());
  const [redditPosts, setRedditPosts] = useState<RedditPost[]>(() =>
    applyLocalVotesToPosts(loadRedditPosts(), localVoteMapRef.current)
  );
  const [liveChatMessages, setLiveChatMessages] = useState<CommunityChatMsg[]>(
    () => loadLiveChat()
  );
  const [aiMessages, setAiMessages] = useState<AiMessage[]>(() =>
    loadAiMessages()
  );
  const [aiSending, setAiSending] = useState(false);
  const [aiServerMode, setAiServerMode] = useState<'gemini' | 'local-finder'>(
    'local-finder'
  );

  const [aboutProfile, setAboutProfile] = useState<AboutProfile>(() =>
    loadAboutProfile()
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    persistSeries(seriesList);
  }, [seriesList]);

  useEffect(() => {
    persistEpisodeComments(episodeComments);
  }, [episodeComments]);

  useEffect(() => {
    persistCharacters(characters);
  }, [characters]);

  useEffect(() => {
    persistVoices(voices);
  }, [voices]);

  useEffect(() => {
    persistRedditPosts(redditPosts);
  }, [redditPosts]);

  useEffect(() => {
    persistLiveChat(liveChatMessages);
  }, [liveChatMessages]);

  useEffect(() => {
    persistAiMessages(aiMessages);
  }, [aiMessages]);

  useEffect(() => {
    persistAboutProfile(aboutProfile);
  }, [aboutProfile]);

  const hydrateFromServer = useCallback(async () => {
    const snapshot = await fetchGlobalState();
    if (!snapshot) return;
    setSeriesList(snapshot.seriesList);
    setCharacters(snapshot.characters);
    setVoices(snapshot.voices);
    setRedditPosts(
      applyLocalVotesToPosts(snapshot.redditPosts, localVoteMapRef.current)
    );
    setLiveChatMessages(snapshot.liveChatMessages);
    setEpisodeComments(snapshot.episodeComments);
    setAboutProfile(snapshot.aboutProfile);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { aiConfigured?: boolean } | null) => {
        if (data?.aiConfigured) {
          setAiServerMode('gemini');
        }
      })
      .catch(() => {
        setAiServerMode('local-finder');
      });

    void hydrateFromServer();

    const unsubscribe = subscribeGlobalSync({
      onStatusChange: (connected) => setGlobalSyncConnected(connected),
      onReconnect: () => {
        void hydrateFromServer();
      },
      onEvent: (event) => {
        switch (event.type) {
          case 'connected':
          case 'presence:count':
            setOnlineUsers(Math.max(1, event.onlineCount));
            break;
          case 'series:created':
            setSeriesList((prev) => upsertById(prev, event.series, true));
            break;
          case 'series:updated':
            setSeriesList((prev) => upsertById(prev, event.series, false));
            break;
          case 'episode:created':
            setSeriesList((prev) =>
              mergeEpisodeIntoSeries(prev, event.seriesId, event.episode)
            );
            break;
          case 'character:created':
          case 'character:updated':
            setCharacters((prev) => upsertById(prev, event.character, true));
            break;
          case 'character:deleted':
            setCharacters((prev) => prev.filter((c) => c.id !== event.id));
            break;
          case 'voice:created':
            setVoices((prev) => upsertById(prev, event.voice, true));
            break;
          case 'voice:deleted':
            setVoices((prev) => prev.filter((v) => v.id !== event.id));
            break;
          case 'episodeComment:created':
            setEpisodeComments((prev) => upsertById(prev, event.comment, true));
            break;
          case 'post:created':
            setRedditPosts((prev) =>
              applyLocalVotesToPosts(
                upsertById(prev, event.post, true),
                localVoteMapRef.current
              )
            );
            break;
          case 'post:updated':
            setRedditPosts((prev) =>
              applyLocalVotesToPosts(
                upsertById(prev, event.post, false),
                localVoteMapRef.current
              )
            );
            break;
          case 'chat:created':
            setLiveChatMessages((prev) => upsertById(prev, event.message, false));
            break;
          case 'about:updated':
            setAboutProfile(event.aboutProfile);
            break;
        }
      },
    });

    return () => {
      unsubscribe();
    };
  }, [hydrateFromServer]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => dismissToast(id), 3800);
    },
    [dismissToast]
  );

  const setReaderHandle = useCallback(
    (raw: string) => {
      const cleaned = raw.trim().replace(/\s+/g, '_');
      if (!cleaned) return;
      const formatted = cleaned.startsWith('u/') ? cleaned : `u/${cleaned}`;
      setReaderHandleState(formatted);
      persistReaderHandle(formatted);
      addToast({ type: 'success', title: `Handle updated to ${formatted}` });
    },
    [addToast]
  );

  const openSeries = useCallback(
    (seriesId: string, episodeId?: string) => {
      const series = seriesList.find((s) => s.id === seriesId);
      if (!series) return;
      setSelectedSeriesId(seriesId);
      setSelectedEpisodeId(episodeId || series.episodes[0]?.id || '');
      setActiveSection('reader');
      void postGlobalAction(`/api/series/${encodeURIComponent(seriesId)}/view`, 'POST');
    },
    [seriesList]
  );

  const openEpisodeReader = useCallback((seriesId: string, episodeId: string) => {
    setSelectedSeriesId(seriesId);
    setSelectedEpisodeId(episodeId);
    setActiveSection('reader');
    void postGlobalAction(`/api/series/${encodeURIComponent(seriesId)}/view`, 'POST');
  }, []);

  const openCharactersForSeries = useCallback((seriesId: string) => {
    setSelectedCharacterSeriesId(seriesId);
    setActiveSection('characters');
  }, []);

  const createSeriesWithEpisode = useCallback(
    async (input: {
      title: string;
      creator: string;
      genre: ManhwaGenre;
      synopsis: string;
      coverFile: File | null;
      episodeTitle: string;
      format: EpisodeFormat;
      imageFiles: File[];
      pdfFile: File | null;
      voiceTrackId?: string;
    }) => {
      const seriesId = `series_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const epId = `ep_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;

      const coverRef = input.coverFile
        ? await saveMediaBlob(input.coverFile, 'cover')
        : '/src/assets/images/manhwa_cover_eclipse_1795102542452.jpg';

      const pageImageRefs: string[] = [];
      if (input.format === 'images') {
        for (const f of input.imageFiles) {
          pageImageRefs.push(await saveMediaBlob(f, 'panel'));
        }
      }

      const pdfRef =
        input.format === 'pdf' && input.pdfFile
          ? await saveMediaBlob(input.pdfFile, 'pdf')
          : undefined;

      const episode: ManhwaEpisode = {
        id: epId,
        seriesId,
        number: 1,
        title: input.episodeTitle.trim(),
        format: input.format,
        pageImageRefs,
        pdfRef,
        pdfFileName: input.pdfFile?.name,
        voiceTrackId: input.voiceTrackId || undefined,
        likes: 1,
        publishedAt: new Date().toISOString(),
      };

      const newSeries: ManhwaSeries = {
        id: seriesId,
        title: input.title.trim(),
        creator: input.creator.trim() || readerHandle.replace(/^u\//, ''),
        genre: input.genre,
        synopsis: input.synopsis.trim(),
        coverRef,
        updateDay: 'NEW',
        views: 1,
        likes: 1,
        featured: true,
        episodes: [episode],
      };

      setSeriesList((prev) => upsertById(prev, newSeries, true));
      setSelectedSeriesId(seriesId);
      setSelectedEpisodeId(epId);
      setSelectedCharacterSeriesId(seriesId);
      setActiveSection('reader');

      void postGlobalAction('/api/series', 'POST', { series: newSeries });

      addToast({
        type: 'success',
        title: 'Manhwa published globally!',
        message: `${newSeries.title} (${input.format.toUpperCase()}) is live for all readers.`,
      });
    },
    [readerHandle, addToast]
  );

  const addEpisodeToSeries = useCallback(
    async (input: {
      seriesId: string;
      episodeTitle: string;
      format: EpisodeFormat;
      imageFiles: File[];
      pdfFile: File | null;
      voiceTrackId?: string;
    }) => {
      const epId = `ep_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const pageImageRefs: string[] = [];
      if (input.format === 'images') {
        for (const f of input.imageFiles) {
          pageImageRefs.push(await saveMediaBlob(f, 'panel'));
        }
      }
      const pdfRef =
        input.format === 'pdf' && input.pdfFile
          ? await saveMediaBlob(input.pdfFile, 'pdf')
          : undefined;

      const parent = seriesList.find((s) => s.id === input.seriesId);
      const nextNum = (parent?.episodes.length || 0) + 1;
      const ep: ManhwaEpisode = {
        id: epId,
        seriesId: input.seriesId,
        number: nextNum,
        title: input.episodeTitle.trim(),
        format: input.format,
        pageImageRefs,
        pdfRef,
        pdfFileName: input.pdfFile?.name,
        voiceTrackId: input.voiceTrackId || undefined,
        likes: 1,
        publishedAt: new Date().toISOString(),
      };

      setSeriesList((prev) => mergeEpisodeIntoSeries(prev, input.seriesId, ep));
      setSelectedSeriesId(input.seriesId);
      setSelectedEpisodeId(epId);
      setActiveSection('reader');

      void postGlobalAction(
        `/api/series/${encodeURIComponent(input.seriesId)}/episodes`,
        'POST',
        { episode: ep }
      );

      addToast({
        type: 'success',
        title: 'New episode published globally!',
      });
    },
    [seriesList, addToast]
  );

  const likeEpisode = useCallback((seriesId: string, episodeId: string) => {
    setSeriesList((prev) =>
      prev.map((s) =>
        s.id === seriesId
          ? {
              ...s,
              likes: s.likes + 1,
              episodes: s.episodes.map((ep) =>
                ep.id === episodeId ? { ...ep, likes: ep.likes + 1 } : ep
              ),
            }
          : s
      )
    );
    void postGlobalAction(
      `/api/series/${encodeURIComponent(seriesId)}/episodes/${encodeURIComponent(episodeId)}/like`,
      'POST'
    );
  }, []);

  const likeSeries = useCallback((seriesId: string) => {
    setSeriesList((prev) =>
      prev.map((s) => (s.id === seriesId ? { ...s, likes: s.likes + 1 } : s))
    );
    void postGlobalAction(`/api/series/${encodeURIComponent(seriesId)}/like`, 'POST');
  }, []);

  const addEpisodeComment = useCallback(
    (seriesId: string, episodeId: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const comment: EpisodeComment = {
        id: `epcom_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        seriesId,
        episodeId,
        author: readerHandle,
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      setEpisodeComments((prev) => upsertById(prev, comment, true));
      void postGlobalAction(
        `/api/episodes/${encodeURIComponent(episodeId)}/comments`,
        'POST',
        { comment }
      );
      addToast({ type: 'success', title: 'Comment posted for all readers' });
    },
    [readerHandle, addToast]
  );

  const addCharacter = useCallback(
    async (input: {
      seriesId: string;
      name: string;
      role: string;
      avatarFile?: File | null;
      height: string;
      weight: string;
      powerLevel: string;
      description: string;
      backstory: string;
    }) => {
      const parentSeries = seriesList.find((s) => s.id === input.seriesId);
      const avatarRef = input.avatarFile
        ? await saveMediaBlob(input.avatarFile, 'character')
        : parentSeries?.coverRef;

      const next: ManhwaCharacter = {
        id: `char_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        seriesId: input.seriesId,
        name: input.name.trim(),
        role: input.role.trim() || 'Main Character',
        avatarRef,
        height: input.height.trim(),
        weight: input.weight.trim(),
        powerLevel: input.powerLevel.trim(),
        description: input.description.trim(),
        backstory: input.backstory.trim(),
        createdAt: new Date().toISOString(),
      };
      setCharacters((prev) => upsertById(prev, next, true));
      void postGlobalAction('/api/characters', 'POST', { character: next });
      addToast({
        type: 'success',
        title: `Character "${next.name}" added`,
        message: parentSeries ? `Linked to ${parentSeries.title}` : undefined,
      });
      return next;
    },
    [seriesList, addToast]
  );

  const updateCharacter = useCallback(
    async (
      id: string,
      input: {
        seriesId: string;
        name: string;
        role: string;
        avatarFile?: File | null;
        height: string;
        weight: string;
        powerLevel: string;
        description: string;
        backstory: string;
      }
    ) => {
      const uploadedAvatar = input.avatarFile
        ? await saveMediaBlob(input.avatarFile, 'character')
        : undefined;

      let updatedChar: ManhwaCharacter | null = null;
      setCharacters((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          updatedChar = {
            ...c,
            seriesId: input.seriesId,
            name: input.name.trim(),
            role: input.role.trim() || c.role,
            avatarRef: uploadedAvatar || c.avatarRef,
            height: input.height.trim(),
            weight: input.weight.trim(),
            powerLevel: input.powerLevel.trim(),
            description: input.description.trim(),
            backstory: input.backstory.trim(),
          };
          return updatedChar;
        })
      );

      if (updatedChar) {
        void postGlobalAction(
          `/api/characters/${encodeURIComponent(id)}`,
          'PUT',
          { character: updatedChar }
        );
      }

      addToast({
        type: 'success',
        title: `Character "${input.name.trim()}" updated`,
      });
    },
    [addToast]
  );

  const deleteCharacter = useCallback(
    (id: string) => {
      setCharacters((prev) => prev.filter((c) => c.id !== id));
      void postGlobalAction(`/api/characters/${encodeURIComponent(id)}`, 'DELETE');
      addToast({ type: 'info', title: 'Character deleted' });
    },
    [addToast]
  );

  const addUploadedVoice = useCallback(
    async (input: {
      title: string;
      speaker: string;
      mood: string;
      file: File;
      sourceType: VoiceSourceType;
      linkedSeriesId?: string;
      linkedEpisodeTitle?: string;
    }) => {
      const audioRef = await saveMediaBlob(input.file, 'voice');
      const track: VoiceTrack = {
        id: `voice_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        title: input.title.trim(),
        speaker: input.speaker.trim() || readerHandle,
        mood: input.mood.trim() || 'Expressive',
        sourceType: input.sourceType,
        audioRef,
        linkedSeriesId: input.linkedSeriesId || undefined,
        linkedEpisodeTitle: input.linkedEpisodeTitle || undefined,
        createdAt: new Date().toISOString(),
      };
      setVoices((prev) => upsertById(prev, track, true));
      void postGlobalAction('/api/voices', 'POST', { voice: track });
      addToast({
        type: 'success',
        title: 'Voice track published globally',
        message: track.title,
      });
      return track;
    },
    [readerHandle, addToast]
  );

  const addTtsVoice = useCallback(
    (input: {
      title: string;
      speaker: string;
      mood: string;
      ttsText: string;
      ttsRate: number;
      ttsPitch: number;
      linkedSeriesId?: string;
      linkedEpisodeTitle?: string;
    }) => {
      const track: VoiceTrack = {
        id: `voice_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        title: input.title.trim(),
        speaker: input.speaker.trim() || 'AI Voice Cue',
        mood: input.mood.trim() || 'Dramatic',
        sourceType: 'tts',
        ttsText: input.ttsText.trim(),
        ttsRate: input.ttsRate,
        ttsPitch: input.ttsPitch,
        linkedSeriesId: input.linkedSeriesId || undefined,
        linkedEpisodeTitle: input.linkedEpisodeTitle || undefined,
        createdAt: new Date().toISOString(),
      };
      setVoices((prev) => upsertById(prev, track, true));
      void postGlobalAction('/api/voices', 'POST', { voice: track });
      addToast({
        type: 'success',
        title: 'Voice cue shared globally',
        message: track.title,
      });
      return track;
    },
    [addToast]
  );

  const deleteVoice = useCallback(
    (id: string) => {
      setVoices((prev) => prev.filter((v) => v.id !== id));
      void postGlobalAction(`/api/voices/${encodeURIComponent(id)}`, 'DELETE');
      addToast({ type: 'info', title: 'Voice track removed' });
    },
    [addToast]
  );

  const createRedditPost = useCallback(
    async (input: {
      channel: RedditChannel;
      title: string;
      body: string;
      imageFile?: File | null;
    }) => {
      const imageRef = input.imageFile
        ? await saveMediaBlob(input.imageFile, 'post')
        : undefined;
      const postId = `post_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const newPost: RedditPost = {
        id: postId,
        channel: input.channel,
        author: readerHandle,
        title: input.title.trim(),
        body: input.body.trim(),
        imageRef,
        score: 1,
        userVote: 1,
        createdAt: new Date().toISOString(),
        comments: [],
      };
      localVoteMapRef.current = { ...localVoteMapRef.current, [postId]: 1 };
      persistLocalVoteMap(localVoteMapRef.current);

      setRedditPosts((prev) => upsertById(prev, newPost, true));
      void postGlobalAction('/api/posts', 'POST', { post: newPost });
      addToast({
        type: 'success',
        title: `Posted globally to ${input.channel}`,
      });
    },
    [readerHandle, addToast]
  );

  const voteRedditPost = useCallback((postId: string, dir: 1 | -1) => {
    let deltaToSend = 0;
    setRedditPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = applyVote(p.score, p.userVote, dir);
        deltaToSend = next.score - p.score;
        localVoteMapRef.current = {
          ...localVoteMapRef.current,
          [postId]: next.userVote,
        };
        persistLocalVoteMap(localVoteMapRef.current);
        return { ...p, ...next };
      })
    );
    if (deltaToSend !== 0) {
      void postGlobalAction(
        `/api/posts/${encodeURIComponent(postId)}/vote`,
        'POST',
        { delta: deltaToSend }
      );
    }
  }, []);

  const addRedditComment = useCallback(
    (postId: string, body: string, parentCommentId?: string) => {
      const commentId = `com_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const newComment: RedditComment = {
        id: commentId,
        author: readerHandle,
        body: body.trim(),
        score: 1,
        userVote: 1,
        createdAt: new Date().toISOString(),
        replies: [],
      };
      localVoteMapRef.current = { ...localVoteMapRef.current, [commentId]: 1 };
      persistLocalVoteMap(localVoteMapRef.current);

      setRedditPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          if (!parentCommentId) {
            return { ...p, comments: [newComment, ...p.comments] };
          }
          return {
            ...p,
            comments: insertNestedReply(p.comments, parentCommentId, newComment),
          };
        })
      );

      void postGlobalAction(
        `/api/posts/${encodeURIComponent(postId)}/comments`,
        'POST',
        { comment: newComment, parentCommentId }
      );
    },
    [readerHandle]
  );

  const voteRedditComment = useCallback(
    (postId: string, commentId: string, dir: 1 | -1) => {
      let deltaToSend = 0;
      setRedditPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const prevVote = findCommentVote(p.comments, commentId);
          const nextVote: VoteDirection = prevVote === dir ? 0 : dir;
          deltaToSend = nextVote - prevVote;
          localVoteMapRef.current = {
            ...localVoteMapRef.current,
            [commentId]: nextVote,
          };
          persistLocalVoteMap(localVoteMapRef.current);
          return { ...p, comments: updateCommentVote(p.comments, commentId, dir) };
        })
      );
      if (deltaToSend !== 0) {
        void postGlobalAction(
          `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/vote`,
          'POST',
          { delta: deltaToSend }
        );
      }
    },
    []
  );

  const sendLiveChatMessage = useCallback(
    (channel: RedditChannel, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const msg: CommunityChatMsg = {
        id: `chat_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        channel,
        author: readerHandle,
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      setLiveChatMessages((prev) => upsertById(prev, msg, false));
      void postGlobalAction('/api/chat-messages', 'POST', { message: msg });
    },
    [readerHandle]
  );

  const sendAiQuestion = useCallback(
    async (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed || aiSending) return;

      const userMsg: AiMessage = {
        id: `ai_u_${Date.now().toString(36)}`,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const historyPayload = [...aiMessages, userMsg]
        .filter((m) => m.source !== 'error')
        .slice(-12)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      setAiMessages((prev) => [...prev, userMsg]);
      setAiSending(true);

      const controller = new AbortController();
      const fetchTimer = setTimeout(() => controller.abort(), 35000);

      try {
        const catalogContext = buildCatalogContextSummary(seriesList, characters);
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyPayload,
            catalogContext,
          }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const local = findManhwaMatchesAndAnswer(trimmed, seriesList, characters);
          setAiServerMode('local-finder');
          setAiMessages((prev) => [
            ...prev,
            {
              id: `ai_a_${Date.now().toString(36)}`,
              role: 'assistant',
              content: local.reply,
              matchedSeriesIds: local.matchedSeriesIds,
              source: 'local-finder',
              createdAt: new Date().toISOString(),
            },
          ]);
          return;
        }

        const data = (await res.json()) as {
          mode?: string;
          reply?: string;
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || `AI request failed (${res.status})`);
        }

        if (data.mode === 'gemini' && data.reply) {
          const replyText = data.reply;
          setAiServerMode('gemini');
          const matchedSeriesIds = extractMentionedSeriesIds(
            replyText,
            seriesList
          );
          setAiMessages((prev) => [
            ...prev,
            {
              id: `ai_a_${Date.now().toString(36)}`,
              role: 'assistant',
              content: replyText,
              matchedSeriesIds,
              source: 'gemini',
              createdAt: new Date().toISOString(),
            },
          ]);
          return;
        }

        setAiServerMode('local-finder');
        const local = findManhwaMatchesAndAnswer(trimmed, seriesList, characters);
        setAiMessages((prev) => [
          ...prev,
          {
            id: `ai_a_${Date.now().toString(36)}`,
            role: 'assistant',
            content: local.reply,
            matchedSeriesIds: local.matchedSeriesIds,
            source: 'local-finder',
            createdAt: new Date().toISOString(),
          },
        ]);
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === 'AbortError'
            ? 'AI request timed out after 35 seconds. Please try again.'
            : err instanceof Error
              ? err.message
              : 'Unable to reach AI service right now.';
        setAiMessages((prev) => [
          ...prev,
          {
            id: `ai_e_${Date.now().toString(36)}`,
            role: 'assistant',
            content: `AI response issue: ${msg}`,
            source: 'error',
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        clearTimeout(fetchTimer);
        setAiSending(false);
      }
    },
    [aiMessages, aiSending, seriesList, characters]
  );

  const searchLocalCatalog = useCallback(
    (prompt: string) => {
      const local = findManhwaMatchesAndAnswer(prompt, seriesList, characters);
      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai_l_${Date.now().toString(36)}`,
          role: 'assistant',
          content: local.reply,
          matchedSeriesIds: local.matchedSeriesIds,
          source: 'local-finder',
          createdAt: new Date().toISOString(),
        },
      ]);
    },
    [seriesList, characters]
  );

  const clearAiHistory = useCallback(() => {
    setAiMessages(SEED_AI_MESSAGES);
    addToast({ type: 'info', title: 'AI chat cleared' });
  }, [addToast]);

  const updateAboutInfo = useCallback(
    (patch: Partial<AboutProfile>) => {
      setAboutProfile((prev) => ({ ...prev, ...patch }));
      void postGlobalAction('/api/about', 'PUT', { patch });
      addToast({ type: 'success', title: 'About section updated' });
    },
    [addToast]
  );

  const updateFounderAvatar = useCallback(
    async (file: File) => {
      const ref = await saveMediaBlob(file, 'avatar');
      setAboutProfile((prev) => ({ ...prev, founderAvatarRef: ref }));
      void postGlobalAction('/api/about', 'PUT', {
        patch: { founderAvatarRef: ref },
      });
      addToast({ type: 'success', title: 'Owner photo updated' });
    },
    [addToast]
  );

  const addSocialHandle = useCallback(
    (handle: Omit<SocialHandle, 'id'>) => {
      const item: SocialHandle = {
        ...handle,
        id: `soc_${Date.now().toString(36)}`,
      };
      setAboutProfile((prev) => ({
        ...prev,
        socialHandles: upsertById(prev.socialHandles, item, false),
      }));
      void postGlobalAction('/api/about/social', 'POST', { handle: item });
      addToast({
        type: 'success',
        title: `${handle.platform} handle added`,
      });
    },
    [addToast]
  );

  const removeSocialHandle = useCallback(
    (id: string) => {
      setAboutProfile((prev) => ({
        ...prev,
        socialHandles: prev.socialHandles.filter((h) => h.id !== id),
      }));
      void postGlobalAction(`/api/about/social/${encodeURIComponent(id)}`, 'DELETE');
      addToast({ type: 'info', title: 'Social handle removed' });
    },
    [addToast]
  );

  return (
    <ManhwaContext.Provider
      value={{
        activeSection,
        setActiveSection,
        searchQuery,
        setSearchQuery,
        readerHandle,
        setReaderHandle,
        globalSyncConnected,
        onlineUsers,
        seriesList,
        selectedSeriesId,
        selectedEpisodeId,
        openSeries,
        openEpisodeReader,
        createSeriesWithEpisode,
        addEpisodeToSeries,
        likeEpisode,
        likeSeries,
        episodeComments,
        addEpisodeComment,
        characters,
        selectedCharacterSeriesId,
        setSelectedCharacterSeriesId,
        openCharactersForSeries,
        addCharacter,
        updateCharacter,
        deleteCharacter,
        voices,
        addUploadedVoice,
        addTtsVoice,
        deleteVoice,
        redditPosts,
        createRedditPost,
        voteRedditPost,
        addRedditComment,
        voteRedditComment,
        liveChatMessages,
        sendLiveChatMessage,
        aiMessages,
        aiSending,
        aiServerMode,
        sendAiQuestion,
        searchLocalCatalog,
        clearAiHistory,
        aboutProfile,
        updateAboutInfo,
        updateFounderAvatar,
        addSocialHandle,
        removeSocialHandle,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </ManhwaContext.Provider>
  );
}

export function useManhwa(): ManhwaContextValue {
  const ctx = useContext(ManhwaContext);
  if (!ctx) {
    throw new Error('useManhwa must be used inside ManhwaProvider');
  }
  return ctx;
}
