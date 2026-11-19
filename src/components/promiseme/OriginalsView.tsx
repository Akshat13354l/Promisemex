import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  Heart,
  Mic,
  Search,
  Upload,
  Users,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { ManhwaGenre } from '../../types/manhwa';
import { filterSeries, MANHWA_GENRES } from '../../utils/manhwaLogic';
import { MediaImage } from './MediaAsset';

export function OriginalsView() {
  const {
    seriesList,
    characters,
    searchQuery,
    setSearchQuery,
    openSeries,
    openCharactersForSeries,
    setActiveSection,
    voices,
  } = useManhwa();

  const [selectedGenre, setSelectedGenre] = useState<'All' | ManhwaGenre>('All');
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featuredPool = seriesList.filter((s) => s.featured);
  const heroSeries =
    featuredPool[featuredIndex % Math.max(1, featuredPool.length)] ||
    seriesList[0];

  const filtered = filterSeries(seriesList, selectedGenre, searchQuery);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Webtoon Featured Banner */}
      {heroSeries && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-white dark:border-slate-800">
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
              <div>
                <p className="text-xs font-bold tracking-wide accent-text">
                  Featured Original · {heroSeries.genre} · {heroSeries.updateDay}
                </p>
                <h1
                  className="mt-3 font-display font-extrabold tracking-tight text-white"
                  style={{
                    fontSize: 'clamp(2rem, 3.6vw, 3.25rem)',
                    lineHeight: 1.08,
                    textWrap: 'balance',
                  }}
                >
                  {heroSeries.title}
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  {heroSeries.synopsis}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openSeries(heroSeries.id)}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold accent-bg transition-colors whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Read Episode 1</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('upload')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Manhwa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCharactersForSeries(heroSeries.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>
                      Characters (
                      {characters.filter((c) => c.seriesId === heroSeries.id).length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('voices')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Voices ({voices.length})</span>
                  </button>
                </div>
              </div>

              {/* Spotlight Switcher */}
              {featuredPool.length > 1 && (
                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-5">
                  {featuredPool.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFeaturedIndex(idx)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        idx === featuredIndex % featuredPool.length
                          ? 'accent-bg'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative min-h-[280px] lg:col-span-5 lg:min-h-[400px]">
              <MediaImage
                srcRef={heroSeries.coverRef}
                alt={`${heroSeries.title} cover artwork`}
                className="h-full max-h-[440px] w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-slate-950 lg:via-transparent"
              />
            </div>
          </div>
        </section>
      )}

      {/* Search & Genre Bar */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Originals & Creator Releases
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              High-graphics vertical scroll manhwas and PDF chapters — open to read with zero verification.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="manhwa-search" className="sr-only">
              Search manhwa titles or creators
            </label>
            <input
              id="manhwa-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search manhwa or creator..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Genre Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter manhwa by genre"
          className="flex flex-wrap items-center gap-1 self-start rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
        >
          {(['All', ...MANHWA_GENRES] as const).map((g) => {
            const active = selectedGenre === g;
            return (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedGenre(g)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>

        {/* Webtoon Series Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No manhwa matched your filter
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try another genre or publish your own high-graphics series right now.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedGenre('All');
                  setSearchQuery('');
                }}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('upload')}
                className="rounded-xl px-4 py-2 text-xs font-bold accent-bg"
              >
                Upload Manhwa
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((series) => {
              const hasPdf = series.episodes.some((e) => e.format === 'pdf');
              const hasVoice = series.episodes.some((e) => Boolean(e.voiceTrackId));
              const charCount = characters.filter(
                (c) => c.seriesId === series.id
              ).length;
              return (
                <article
                  key={series.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => openSeries(series.id)}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100 text-left dark:bg-slate-800"
                  >
                    <MediaImage
                      srcRef={series.coverRef}
                      alt={series.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <p className="text-[11px] font-semibold text-slate-200">
                        {series.genre} · {series.episodes.length} Ep
                        {hasPdf ? ' · PDF' : ''}
                        {hasVoice ? ' · Voiced' : ''}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-bold leading-snug text-white">
                        {series.title}
                      </h3>
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        By {series.creator}
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {series.synopsis}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5 text-rose-500" />
                          {series.likes.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {series.views.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openCharactersForSeries(series.id)}
                          className="font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                        >
                          Cast ({charCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => openSeries(series.id)}
                          className="font-bold accent-text hover:underline"
                        >
                          Read
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
