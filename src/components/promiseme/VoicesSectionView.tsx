import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { VoiceTrack } from '../../types/manhwa';
import { useResolvedMediaUrl } from './MediaAsset';

function VoiceCard({
  track,
  seriesTitle,
  onDelete,
  onOpenSeries,
}: {
  track: VoiceTrack;
  seriesTitle?: string;
  onDelete: () => void;
  onOpenSeries?: () => void;
}) {
  const audioUrl = useResolvedMediaUrl(track.audioRef);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function togglePlayback() {
    if (track.sourceType === 'tts' && track.ttsText) {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (playing) {
        window.speechSynthesis.cancel();
        setPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(track.ttsText);
      utter.rate = track.ttsRate || 1;
      utter.pitch = track.ttsPitch || 1;
      utter.onend = () => setPlaying(false);
      utter.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utter);
      return;
    }

    const el = audioElRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full accent-bg"
            >
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {track.sourceType.toUpperCase()} · {track.mood}
              </p>
              <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                {track.title}
              </h3>
              <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                Voice by {track.speaker}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete voice ${track.title}`}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {track.ttsText && (
          <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs italic text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            “{track.ttsText}”
          </p>
        )}

        {audioUrl && (
          <audio
            ref={audioElRef}
            src={audioUrl}
            controls
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="mt-3 h-9 w-full"
          />
        )}
      </div>

      {seriesTitle && onOpenSeries && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="truncate text-slate-500 dark:text-slate-400">
            Linked: {seriesTitle}
          </span>
          <button
            type="button"
            onClick={onOpenSeries}
            className="inline-flex items-center gap-1 font-bold accent-text hover:underline shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Read</span>
          </button>
        </div>
      )}
    </article>
  );
}

export function VoicesSectionView() {
  const {
    voices,
    seriesList,
    readerHandle,
    addUploadedVoice,
    addTtsVoice,
    deleteVoice,
    openSeries,
    addToast,
  } = useManhwa();

  const [mode, setMode] = useState<'upload' | 'record' | 'tts'>('upload');
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState(readerHandle.replace(/^u\//, ''));
  const [mood, setMood] = useState('Dramatic');
  const [linkedSeriesId, setLinkedSeriesId] = useState(
    seriesList[0]?.id || ''
  );

  // Audio File Upload
  const [audioFile, setAudioFile] = useState<File | null>(null);

  // Browser Mic Recorder
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  // TTS Cue
  const [ttsText, setTtsText] = useState('');
  const [ttsRate, setTtsRate] = useState(1.0);
  const [ttsPitch, setTtsPitch] = useState(1.0);
  const [saving, setSaving] = useState(false);

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      addToast({
        type: 'error',
        title: 'Microphone access unavailable',
        message: 'You can still upload any MP3/WAV/M4A file or create a TTS voice cue.',
      });
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function handleSaveVoice(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!title.trim()) {
      addToast({ type: 'error', title: 'Enter a title for this voice track' });
      return;
    }

    if (mode === 'upload') {
      if (!audioFile) {
        addToast({ type: 'error', title: 'Choose an audio file to upload' });
        return;
      }
      setSaving(true);
      try {
        await addUploadedVoice({
          title,
          speaker,
          mood,
          file: audioFile,
          sourceType: 'upload',
          linkedSeriesId: linkedSeriesId || undefined,
        });
        setTitle('');
        setAudioFile(null);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (mode === 'record') {
      if (!recordedBlob) {
        addToast({ type: 'error', title: 'Record audio first before saving' });
        return;
      }
      const file = new File([recordedBlob], `recording_${Date.now()}.webm`, {
        type: 'audio/webm',
      });
      setSaving(true);
      try {
        await addUploadedVoice({
          title,
          speaker,
          mood,
          file,
          sourceType: 'recorded',
          linkedSeriesId: linkedSeriesId || undefined,
        });
        setTitle('');
        setRecordedBlob(null);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!ttsText.trim()) {
      addToast({ type: 'error', title: 'Enter dialogue text for the voice cue' });
      return;
    }
    addTtsVoice({
      title,
      speaker,
      mood,
      ttsText,
      ttsRate,
      ttsPitch,
      linkedSeriesId: linkedSeriesId || undefined,
    });
    setTitle('');
    setTtsText('');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Voices Studio & Dubbing Library
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Add custom character voices, upload narration audio in any format (MP3, WAV, OGG, M4A), record directly from your mic, or build instant speech cues.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Create / Upload Voice Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            {(
              [
                { id: 'upload', label: 'Upload Audio' },
                { id: 'record', label: 'Record Mic' },
                { id: 'tts', label: 'Custom Speech' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                  mode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSaveVoice} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="voice-title"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Voice Track Title
              </label>
              <input
                id="voice-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Chapter 1 Battle Monologue"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="voice-speaker"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Character / Actor
                </label>
                <input
                  id="voice-speaker"
                  type="text"
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="voice-mood"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Tone / Style
                </label>
                <input
                  id="voice-mood"
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="Dramatic, Calm, Action"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="voice-series-link"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Link to Manhwa Series
              </label>
              <select
                id="voice-series-link"
                value={linkedSeriesId}
                onChange={(e) => setLinkedSeriesId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">General Voice Library</option>
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'upload' && (
              <div>
                <label
                  htmlFor="voice-file-input"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Audio File (MP3, WAV, OGG, M4A, WEBM)
                </label>
                <input
                  id="voice-file-input"
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                  className="block w-full rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-slate-800 dark:border-slate-700 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
                />
              </div>
            )}

            {mode === 'record' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-950">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold accent-bg"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Start Mic Recording</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <Square className="h-4 w-4" />
                    <span>Stop Recording ({recordSeconds}s)</span>
                  </button>
                )}
                {recordedBlob && !isRecording && (
                  <p className="mt-2 text-xs font-semibold accent-text">
                    Recorded clip ready ({Math.round(recordedBlob.size / 1024)} KB)
                  </p>
                )}
              </div>
            )}

            {mode === 'tts' && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="tts-script"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Dialogue / Narration Script
                  </label>
                  <textarea
                    id="tts-script"
                    rows={3}
                    value={ttsText}
                    onChange={(e) => setTtsText(e.target.value)}
                    placeholder="Type the character line or narration to speak..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="block">
                    <span className="font-semibold">Speed: {ttsRate}x</span>
                    <input
                      type="range"
                      min="0.6"
                      max="1.6"
                      step="0.05"
                      value={ttsRate}
                      onChange={(e) => setTtsRate(Number(e.target.value))}
                      className="mt-1 w-full"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold">Pitch: {ttsPitch}</span>
                    <input
                      type="range"
                      min="0.6"
                      max="1.5"
                      step="0.05"
                      value={ttsPitch}
                      onChange={(e) => setTtsPitch(Number(e.target.value))}
                      className="mt-1 w-full"
                    />
                  </label>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold accent-bg disabled:opacity-50"
            >
              {mode === 'upload' ? (
                <Upload className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              <span>
                {saving ? 'Uploading Voice Globally...' : 'Save Voice to Library'}
              </span>
            </button>
          </form>
        </section>

        {/* Voice Library Cards */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Available Voice Tracks
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {voices.length} tracks
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {voices.map((track) => {
              const linked = seriesList.find(
                (s) => s.id === track.linkedSeriesId
              );
              return (
                <VoiceCard
                  key={track.id}
                  track={track}
                  seriesTitle={linked?.title}
                  onDelete={() => deleteVoice(track.id)}
                  onOpenSeries={
                    linked ? () => openSeries(linked.id) : undefined
                  }
                />
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
