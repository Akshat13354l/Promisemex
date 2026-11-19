import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, MessageSquare, Mic, Search, User, X } from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { MediaImage } from './MediaAsset';

type ResultKind = 'series' | 'character' | 'voice' | 'post';

interface SearchResult {
  key: string;
  kind: ResultKind;
  title: string;
  subtitle: string;
  imageRef?: string;
  onSelect: () => void;
}

const GROUP_LABELS: Record<ResultKind, string> = {
  series: 'Manhwa',
  character: 'Characters',
  voice: 'Voices',
  post: 'Community',
};

const MAX_PER_GROUP = 4;

function matches(q: string, ...fields: (string | undefined)[]) {
  return fields.some((f) => f && f.toLowerCase().includes(q));
}

interface GlobalSearchProps {
  /** Focus the input as soon as it mounts (used by the mobile search row). */
  autoFocus?: boolean;
  /** Called after the user picks a result or submits a search. */
  onDone?: () => void;
  /** Register the global "/" and Ctrl/Cmd+K shortcuts. */
  enableShortcut?: boolean;
}

export function GlobalSearch({ autoFocus, onDone, enableShortcut }: GlobalSearchProps) {
  const {
    seriesList,
    characters,
    voices,
    redditPosts,
    openSeries,
    openCharactersForSeries,
    setActiveSection,
    setSearchQuery,
  } = useManhwa();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim().toLowerCase();

  const results = useMemo<SearchResult[]>(() => {
    if (!trimmed) return [];
    const seriesTitle = (id?: string) =>
      seriesList.find((s) => s.id === id)?.title;

    const series: SearchResult[] = seriesList
      .filter((s) => matches(trimmed, s.title, s.creator, s.genre, s.synopsis))
      .slice(0, MAX_PER_GROUP)
      .map((s) => ({
        key: `series-${s.id}`,
        kind: 'series',
        title: s.title,
        subtitle: `${s.genre} · by ${s.creator}`,
        imageRef: s.coverRef,
        onSelect: () => openSeries(s.id),
      }));

    const chars: SearchResult[] = characters
      .filter((c) => matches(trimmed, c.name, c.role, c.description))
      .slice(0, MAX_PER_GROUP)
      .map((c) => ({
        key: `character-${c.id}`,
        kind: 'character',
        title: c.name,
        subtitle: [c.role, seriesTitle(c.seriesId)].filter(Boolean).join(' · '),
        imageRef: c.avatarRef,
        onSelect: () => openCharactersForSeries(c.seriesId),
      }));

    const voiceResults: SearchResult[] = voices
      .filter((v) => matches(trimmed, v.title, v.speaker, v.mood, v.ttsText))
      .slice(0, MAX_PER_GROUP)
      .map((v) => ({
        key: `voice-${v.id}`,
        kind: 'voice',
        title: v.title,
        subtitle: [v.speaker, v.mood].filter(Boolean).join(' · '),
        onSelect: () => setActiveSection('voices'),
      }));

    const posts: SearchResult[] = redditPosts
      .filter((p) => matches(trimmed, p.title, p.body, p.author, p.channel))
      .slice(0, MAX_PER_GROUP)
      .map((p) => ({
        key: `post-${p.id}`,
        kind: 'post',
        title: p.title,
        subtitle: `${p.channel} · u/${p.author}`,
        onSelect: () => setActiveSection('community'),
      }));

    return [...series, ...chars, ...voiceResults, ...posts];
  }, [
    trimmed,
    seriesList,
    characters,
    voices,
    redditPosts,
    openSeries,
    openCharactersForSeries,
    setActiveSection,
  ]);

  useEffect(() => {
    setHighlight(0);
  }, [trimmed]);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // "/" or Ctrl/Cmd+K focuses the search from anywhere.
  useEffect(() => {
    if (!enableShortcut) return;
    function handleKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [enableShortcut]);

  function finish() {
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    onDone?.();
  }

  function selectResult(result: SearchResult) {
    result.onSelect();
    finish();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showAllInOriginals() {
    setSearchQuery(query.trim());
    setActiveSection('originals');
    finish();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!trimmed) return;
      const picked = results[highlight];
      if (picked) selectResult(picked);
      else showAllInOriginals();
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  const showPanel = open && trimmed.length > 0;
  let lastKind: ResultKind | null = null;

  return (
    <div ref={wrapperRef} className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <label htmlFor={autoFocus ? 'global-search-mobile' : 'global-search'} className="sr-only">
        Search manhwa, characters, voices and community posts
      </label>
      <input
        id={autoFocus ? 'global-search-mobile' : 'global-search'}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls="global-search-results"
        aria-autocomplete="list"
        autoComplete="off"
        autoFocus={autoFocus}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search manhwa, characters..."
        className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--accent)] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        enableShortcut && (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800">
            /
          </kbd>
        )
      )}

      {showPanel && (
        <div
          id="global-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
              No results for “{query.trim()}”
            </p>
          ) : (
            results.map((r, i) => {
              const header =
                r.kind !== lastKind ? (
                  <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {GROUP_LABELS[r.kind]}
                  </p>
                ) : null;
              lastKind = r.kind;
              const active = i === highlight;
              return (
                <div key={r.key}>
                  {header}
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => selectResult(r)}
                    className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${
                      active ? 'accent-soft-bg' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ResultIcon result={r} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {r.title}
                      </span>
                      {r.subtitle && (
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                          {r.subtitle}
                        </span>
                      )}
                    </span>
                  </button>
                </div>
              );
            })
          )}
          <button
            type="button"
            onClick={showAllInOriginals}
            className="mt-1 w-full rounded-lg border-t border-slate-100 px-2.5 py-2 text-left text-xs font-semibold accent-text hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
          >
            See all manhwa matching “{query.trim()}”
          </button>
        </div>
      )}
    </div>
  );
}

function ResultIcon({ result }: { result: SearchResult }) {
  if ((result.kind === 'series' || result.kind === 'character') && result.imageRef) {
    return (
      <span className="h-10 w-8 shrink-0 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
        <MediaImage srcRef={result.imageRef} alt={result.title} />
      </span>
    );
  }
  const Icon =
    result.kind === 'series'
      ? BookOpen
      : result.kind === 'character'
        ? User
        : result.kind === 'voice'
          ? Mic
          : MessageSquare;
  return (
    <span className="inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
      <Icon className="h-4 w-4" />
    </span>
  );
}
