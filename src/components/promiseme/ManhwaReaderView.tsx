import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Heart,
  MessageSquare,
  Mic,
  Pause,
  Play,
  Plus,
  Send,
  Users,
  Volume2,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { VoiceTrack } from '../../types/manhwa';
import { MediaImage, useResolvedMediaUrl } from './MediaAsset';

function VoiceMiniPlayer({ track }: { track: VoiceTrack }) {
  const audioUrl = useResolvedMediaUrl(track.audioRef);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [track.id]);

  function togglePlay() {
    if (track.sourceType === 'tts' && track.ttsText) {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (playing) {
        window.speechSynthesis.cancel();
        setPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(track.ttsText);
      utter.rate = (track.ttsRate || 1) * speed;
      utter.pitch = track.ttsPitch || 1;
      utter.onend = () => setPlaying(false);
      utter.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utter);
      return;
    }

    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.playbackRate = speed;
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full accent-bg"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
            <Volume2 className="mr-1 inline h-3.5 w-3.5 accent-text" />
            {track.title}
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {track.speaker} · {track.mood}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {[1, 1.25, 1.5].map((rate) => (
          <button
            key={rate}
            type="button"
            onClick={() => {
              setSpeed(rate);
              if (audioRef.current) audioRef.current.playbackRate = rate;
            }}
            className={`rounded-lg px-2 py-1 font-mono text-[11px] font-semibold ${
              speed === rate
                ? 'accent-bg'
                : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            {rate}x
          </button>
        ))}
      </div>

      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      )}
    </div>
  );
}

export function ManhwaReaderView() {
  const {
    seriesList,
    selectedSeriesId,
    selectedEpisodeId,
    openEpisodeReader,
    openCharactersForSeries,
    setActiveSection,
    likeEpisode,
    voices,
    episodeComments,
    addEpisodeComment,
    readerHandle,
  } = useManhwa();

  const [readerWidth, setReaderWidth] = useState<'standard' | 'wide'>('standard');
  const [readerBg, setReaderBg] = useState<'white' | 'dark'>('dark');
  const [commentDraft, setCommentDraft] = useState('');

  const series =
    seriesList.find((s) => s.id === selectedSeriesId) || seriesList[0];
  const episodeIndex = series
    ? series.episodes.findIndex((e) => e.id === selectedEpisodeId)
    : -1;
  const episode =
    (episodeIndex >= 0 ? series.episodes[episodeIndex] : series?.episodes[0]) ||
    null;

  const pdfUrl = useResolvedMediaUrl(episode?.pdfRef);

  const attachedVoice =
    voices.find((v) => v.id === episode?.voiceTrackId) ||
    voices.find((v) => v.linkedSeriesId === series?.id) ||
    null;

  if (!series || !episode) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-base font-semibold">No episode selected.</p>
        <button
          type="button"
          onClick={() => setActiveSection('originals')}
          className="mt-4 rounded-xl px-4 py-2 text-xs font-bold accent-bg"
        >
          Back to Originals
        </button>
      </div>
    );
  }

  const prevEpisode =
    episodeIndex > 0 ? series.episodes[episodeIndex - 1] : null;
  const nextEpisode =
    episodeIndex >= 0 && episodeIndex < series.episodes.length - 1
      ? series.episodes[episodeIndex + 1]
      : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D10]">
      {/* Reader Sticky Controls */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveSection('originals')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Originals</span>
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {series.title} · {series.creator}
              </p>
              <h1 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {episode.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select episode"
              value={episode.id}
              onChange={(e) => openEpisodeReader(series.id, e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {series.episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.title} ({ep.format.toUpperCase()})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => openCharactersForSeries(series.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Characters</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setReaderWidth((w) => (w === 'standard' ? 'wide' : 'standard'))
              }
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {readerWidth === 'standard' ? 'Wide View' : 'Standard Width'}
            </button>

            <button
              type="button"
              onClick={() =>
                setReaderBg((b) => (b === 'dark' ? 'white' : 'dark'))
              }
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {readerBg === 'dark' ? 'Light Canvas' : 'Dark Canvas'}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('upload')}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold accent-bg"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Episode</span>
            </button>
          </div>
        </div>
      </div>

      {/* Attached Voice Bar */}
      <div className="mx-auto max-w-4xl px-4 pt-4">
        {attachedVoice ? (
          <VoiceMiniPlayer track={attachedVoice} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-600 dark:text-slate-400">
              No voice track attached to this chapter yet.
            </span>
            <button
              type="button"
              onClick={() => setActiveSection('voices')}
              className="inline-flex items-center gap-1 font-bold accent-text hover:underline"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Add Voice in Voices Studio</span>
            </button>
          </div>
        )}
      </div>

      {/* Vertical Scroll Comic Canvas or PDF Viewer */}
      <div
        className={`mt-4 py-6 transition-colors ${
          readerBg === 'dark' ? 'bg-[#090B0E]' : 'bg-white'
        }`}
      >
        <div
          className={`mx-auto px-2 sm:px-4 ${
            readerWidth === 'wide' ? 'max-w-5xl' : 'max-w-3xl'
          }`}
        >
          {episode.format === 'pdf' ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <FileText className="h-4 w-4 accent-text" />
                  <span>{episode.pdfFileName || `${episode.title}.pdf`}</span>
                </div>
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    download={episode.pdfFileName || `${episode.title}.pdf`}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold accent-bg"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </a>
                )}
              </div>

              {pdfUrl ? (
                <iframe
                  title={episode.title}
                  src={pdfUrl}
                  className="h-[78vh] w-full rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800"
                />
              ) : (
                <p className="py-12 text-center text-sm text-slate-500">
                  Loading PDF chapter...
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {episode.pageImageRefs.map((imgRef, idx) => (
                <div key={`${episode.id}_${idx}`} className="w-full overflow-hidden">
                  <MediaImage
                    srcRef={imgRef}
                    alt={`${episode.title} — Panel ${idx + 1}`}
                    className="block w-full h-auto object-contain"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Episode Navigation & Likes */}
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => likeEpisode(series.id, episode.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 tabular-nums"
          >
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
            <span>Like Episode ({episode.likes.toLocaleString()})</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevEpisode}
              onClick={() =>
                prevEpisode && openEpisodeReader(series.id, prevEpisode.id)
              }
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={!nextEpisode}
              onClick={() =>
                nextEpisode && openEpisodeReader(series.id, nextEpisode.id)
              }
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold accent-bg disabled:opacity-40"
            >
              <span>Next Episode</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Global Episode Comments */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 accent-text" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Episode Comments (
                {episodeComments.filter((c) => c.episodeId === episode.id).length}
                )
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Visible to all readers · Posting as{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {readerHandle}
              </strong>
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentDraft.trim()) return;
              addEpisodeComment(series.id, episode.id, commentDraft);
              setCommentDraft('');
            }}
            className="mt-4 flex gap-2"
          >
            <label htmlFor="episode-comment-input" className="sr-only">
              Write a comment for this episode
            </label>
            <input
              id="episode-comment-input"
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder={`Write a public comment on ${episode.title}...`}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!commentDraft.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold accent-bg disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Post</span>
            </button>
          </form>

          <div className="mt-4 space-y-3">
            {episodeComments.filter((c) => c.episodeId === episode.id).length ===
            0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No comments on this chapter yet — share your reaction for everyone!
              </p>
            ) : (
              episodeComments
                .filter((c) => c.episodeId === episode.id)
                .map((c) => (
                  <article
                    key={c.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {c.author}
                      </span>
                      <span className="tabular-nums">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {c.body}
                    </p>
                  </article>
                ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
