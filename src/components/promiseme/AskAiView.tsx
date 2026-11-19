import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  RotateCcw,
  Send,
  Users,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { MediaImage } from './MediaAsset';

const QUICK_PROMPTS = [
  'Mujhe ek Fantasy ya Action manhwa dudhke de',
  'Show me Romance manhwas in the catalog',
  'PDF format me manhwa upload kaise kare?',
  'Characters me height, weight aur backstory kaise add kare?',
];

export function AskAiView() {
  const {
    aiMessages,
    aiSending,
    aiServerMode,
    sendAiQuestion,
    searchLocalCatalog,
    clearAiHistory,
    seriesList,
    openSeries,
    openCharactersForSeries,
  } = useManhwa();

  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [aiMessages.length, aiSending]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || aiSending) return;
    const prompt = draft;
    setDraft('');
    void sendAiQuestion(prompt);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl accent-bg">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              PromiseMe Helper AI
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              One dedicated assistant to find Manhwas, explore character stats, and solve upload or reader questions ·{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {aiServerMode === 'gemini'
                  ? 'Gemini AI Connected'
                  : 'Smart Catalog Assistant'}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearAiHistory}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={aiSending}
            onClick={() => void sendAiQuestion(q)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[var(--accent)] hover:text-slate-900 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation Container */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="max-h-[540px] space-y-4 overflow-y-auto p-5">
          {aiMessages.map((msg, idx) => {
            const matchedSeries = (msg.matchedSeriesIds || [])
              .map((id) => seriesList.find((s) => s.id === id))
              .filter(Boolean);
            const prevUserMsg =
              msg.source === 'error'
                ? [...aiMessages.slice(0, idx)]
                    .reverse()
                    .find((m) => m.role === 'user')
                : undefined;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'accent-bg font-medium'
                      : msg.source === 'error'
                        ? 'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  {msg.content}
                  {msg.source === 'error' && prevUserMsg && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-rose-200 pt-2.5 dark:border-rose-900">
                      <button
                        type="button"
                        disabled={aiSending}
                        onClick={() => void sendAiQuestion(prevUserMsg.content)}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200"
                      >
                        Retry Gemini
                      </button>
                      <button
                        type="button"
                        onClick={() => searchLocalCatalog(prevUserMsg.content)}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold accent-bg"
                      >
                        Search Catalog Locally
                      </button>
                    </div>
                  )}
                </div>

                {/* Matching Manhwa Quick Links */}
                {matchedSeries.length > 0 && (
                  <div className="mt-2.5 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
                    {matchedSeries.map((series) =>
                      series ? (
                        <div
                          key={series.id}
                          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                            <MediaImage
                              srcRef={series.coverRef}
                              alt={series.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {series.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {series.genre} · {series.episodes.length} Ep
                            </p>
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => openSeries(series.id)}
                                className="inline-flex items-center gap-1 accent-text hover:underline"
                              >
                                <BookOpen className="h-3 w-3" />
                                <span>Read</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openCharactersForSeries(series.id)}
                                className="inline-flex items-center gap-1 text-slate-600 hover:underline dark:text-slate-300"
                              >
                                <Users className="h-3 w-3" />
                                <span>Characters</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : null
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {aiSending && (
            <div className="flex items-start">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                Searching manhwa catalog & thinking...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-800"
        >
          <label htmlFor="ask-ai-input" className="sr-only">
            Ask PromiseMe AI to find a manhwa or solve a question
          </label>
          <input
            id="ask-ai-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask anything: e.g. 'Fantasy manhwa dudhke de' or 'How to upload PDF?'..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={aiSending || !draft.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold accent-bg disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
