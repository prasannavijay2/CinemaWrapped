import { useEffect, useState } from 'react';
import { Check, Loader2, Search, Tv, X } from 'lucide-react';
import { fetchSeriesTmdbDetails, searchSeriesTmdb } from '../../services/api';
import { useWrappedStore } from '../../store/useWrappedStore';
import type { SeriesRecord, SeriesSearchResult } from '../../types/movie';
import { getLanguageDisplay, getProxiedTmdbPosterUrl } from '../../utils/genres';

function formatRuntimeHours(minutes: number): string {
  if (minutes <= 0) return '0h';
  const hrs = minutes / 60;
  return hrs >= 10 ? `${Math.round(hrs)}h` : `${hrs.toFixed(1)}h`;
}

function SeriesPosterThumb({ title, posterPath }: { title: string; posterPath: string | null }) {
  const url = posterPath ? getProxiedTmdbPosterUrl(posterPath, 'w342') : null;
  if (url) {
    return (
      <img
        src={url}
        alt={title}
        className="w-12 h-16 rounded-[12px] object-cover shrink-0 bg-white/10"
      />
    );
  }
  return (
    <div className="w-12 h-16 rounded-[12px] bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
      <Tv className="w-5 h-5 text-[#C4B5FD]" />
    </div>
  );
}

export function SeriesSelectionPanel() {
  const selectedSeriesMap = useWrappedStore((s) => s.selectedSeries) ?? {};
  const toggleSeriesSeason = useWrappedStore((s) => s.toggleSeriesSeason);
  const selectAllSeriesSeasons = useWrappedStore((s) => s.selectAllSeriesSeasons);
  const removeSeries = useWrappedStore((s) => s.removeSeries);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SeriesSearchResult[]>([]);
  const [tmdbAvailable, setTmdbAvailable] = useState(true);
  const [searching, setSearching] = useState(false);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [expandedSeries, setExpandedSeries] = useState<SeriesRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const res = await searchSeriesTmdb(trimmed);
        if (cancelled) return;
        setResults(res.series);
        setTmdbAvailable(res.tmdbAvailable);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to search series right now.');
        setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleOpenSeries = async (item: SeriesSearchResult) => {
    const existing = selectedSeriesMap[item.id];
    if (existing) {
      setExpandedSeries(existing.series);
      return;
    }
    setLoadingId(item.id);
    setError(null);
    try {
      const details = await fetchSeriesTmdbDetails(item.id);
      setExpandedSeries(details);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load seasons for this series.');
    } finally {
      setLoadingId(null);
    }
  };

  const addedEntries = Object.values(selectedSeriesMap).sort((a, b) =>
    a.series.name.localeCompare(b.series.name)
  );

  const renderSeasonPicker = (series: SeriesRecord) => {
    const entry = selectedSeriesMap[series.id];
    const completedSet = new Set(entry?.completedSeasonNumbers ?? []);
    const allSelected =
      series.seasons.length > 0 && series.seasons.every((s) => completedSet.has(s.seasonNumber));

    return (
      <div className="mt-3 pt-3 border-t border-white/12 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-[#C4B5FD]">
            Select Completed Seasons ({completedSet.size}/{series.seasons.length})
          </p>
          {series.seasons.length > 1 && !allSelected && (
            <button
              type="button"
              onClick={() => selectAllSeriesSeasons(series)}
              className="text-[11px] font-heading font-bold text-[#B9F36A] hover:underline cursor-pointer"
            >
              Select All Seasons
            </button>
          )}
        </div>

        {series.seasons.length === 0 ? (
          <p className="text-xs text-white/55">No season details found for this series.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {series.seasons.map((season) => {
              const checked = completedSet.has(season.seasonNumber);
              return (
                <button
                  key={season.seasonNumber}
                  type="button"
                  onClick={() => toggleSeriesSeason(series, season.seasonNumber)}
                  aria-pressed={checked}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-heading border transition-all cursor-pointer ${
                    checked
                      ? 'bg-[#B9F36A]/20 border-[#B9F36A] text-[#B9F36A] font-bold shadow-sm'
                      : 'bg-white/[0.06] border-white/15 text-white/80 hover:bg-white/[0.12]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                      checked
                        ? 'bg-[#B9F36A] border-[#B9F36A] text-[#0A0A10]'
                        : 'border-white/35'
                    }`}
                  >
                    {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span>Season {season.seasonNumber}</span>
                  <span className="text-[10px] opacity-75">
                    • {season.episodeCount} ep{season.episodeCount === 1 ? '' : 's'}
                    {season.totalRuntimeMinutes > 0
                      ? ` • ${season.isRuntimeEstimated ? '~' : ''}${formatRuntimeHours(season.totalRuntimeMinutes)}`
                      : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <p className="text-[11px] text-white/50">
          Each completed season adds <strong className="text-[#DDD6FE]">+1 OTT count</strong> and all
          episode hours to your total watch time.
        </p>
      </div>
    );
  };

  return (
    <section className="max-w-3xl mx-auto space-y-6 py-2">
      {/* Search Bar Only */}
      <div className="rounded-[28px] ios-glass-card p-3 sm:p-4 flex items-center gap-3 border border-white/20 focus-within:border-[#B9F36A]/75 transition-colors">
        <Search className="w-5 h-5 text-[#B9F36A] shrink-0 ml-1" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any web series or TV show (e.g. Severance, Sacred Games)..."
          aria-label="Search web series"
          className="flex-1 bg-transparent text-sm sm:text-base text-[#F8F7F4] placeholder:text-white/45 outline-none"
        />
        {searching && <Loader2 className="w-4 h-4 text-[#B9F36A] animate-spin shrink-0" />}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setExpandedSeries(null);
            }}
            aria-label="Clear series search"
            className="p-1.5 rounded-full hover:bg-white/15 text-white/65 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-[20px] bg-[#FF5E8E]/15 border border-[#FF5E8E]/40 px-4 py-3 text-xs sm:text-sm text-[#FF8FA8]">
          {error}
        </div>
      )}

      {!tmdbAvailable && (
        <p className="text-xs text-white/60 text-center">
          Live TMDB series search requires a configured TMDB API key on the server.
        </p>
      )}

      {/* Expanded series season selector from search */}
      {expandedSeries && !(expandedSeries.id in selectedSeriesMap) && (
        <div className="rounded-[26px] ios-glass-card !border-[#7C5CFF]/60 bg-[#7C5CFF]/12 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <SeriesPosterThumb title={expandedSeries.name} posterPath={expandedSeries.posterPath} />
              <div className="min-w-0">
                <h2 className="font-heading font-bold text-base sm:text-lg text-[#F8F7F4] truncate">
                  {expandedSeries.name}
                </h2>
                <p className="text-xs text-white/65">
                  {getLanguageDisplay(expandedSeries.originalLanguage).englishName}
                  {expandedSeries.firstAirDate ? ` • ${expandedSeries.firstAirDate.slice(0, 4)}` : ''}
                  {` • ${expandedSeries.seasons.length} season${expandedSeries.seasons.length === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExpandedSeries(null)}
              aria-label="Close season picker"
              className="p-1.5 rounded-full ios-glass-btn text-white/70 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {renderSeasonPicker(expandedSeries)}
        </div>
      )}

      {/* Search Results */}
      {query.trim().length >= 2 && (
        <div className="space-y-2.5">
          {!searching && results.length === 0 && tmdbAvailable && (
            <p className="text-sm text-white/55 text-center py-6">
              No series matched &ldquo;{query.trim()}&rdquo;.
            </p>
          )}
          {results.map((item) => {
            const isLoading = loadingId === item.id;
            const isAdded = item.id in selectedSeriesMap;
            const year = item.firstAirDate?.slice(0, 4);
            const lang = getLanguageDisplay(item.originalLanguage);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenSeries(item)}
                disabled={isLoading}
                className={`w-full text-left rounded-[22px] p-3 flex items-center gap-3 ios-glass-card transition-all cursor-pointer ${
                  isAdded
                    ? '!border-[#B9F36A]/65 bg-[#B9F36A]/10'
                    : 'hover:border-[#7C5CFF]/65'
                }`}
              >
                <SeriesPosterThumb title={item.name} posterPath={item.posterPath} />
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-bold text-sm sm:text-base text-[#F8F7F4] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-white/60 truncate">
                    {lang.englishName}
                    {year ? ` • ${year}` : ''}
                    {item.voteAverage > 0 ? ` • ★ ${item.voteAverage.toFixed(1)}` : ''}
                  </p>
                </div>
                <span
                  className={`px-3.5 py-1.5 rounded-full text-xs font-heading font-bold shrink-0 inline-flex items-center gap-1.5 ${
                    isAdded
                      ? 'bg-[#B9F36A]/20 text-[#B9F36A] border border-[#B9F36A]/55'
                      : 'bg-[#7C5CFF]/80 text-white'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : isAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{selectedSeriesMap[item.id].completedSeasonNumbers.length} Selected</span>
                    </>
                  ) : (
                    <span>Pick Seasons</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected / Completed Series List */}
      {addedEntries.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-white/12">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-heading font-bold uppercase tracking-widest text-[#B9F36A]">
              Your Completed Series ({addedEntries.length})
            </h2>
          </div>

          <div className="space-y-3">
            {addedEntries.map(({ series, completedSeasonNumbers }) => {
              const pickedSet = new Set(completedSeasonNumbers);
              const pickedSeasons = series.seasons.filter((s) => pickedSet.has(s.seasonNumber));
              const epCount = pickedSeasons.reduce((acc, s) => acc + s.episodeCount, 0);
              const minSum = pickedSeasons.reduce((acc, s) => acc + s.totalRuntimeMinutes, 0);
              return (
                <div
                  key={series.id}
                  className="rounded-[26px] ios-glass-card !border-[#B9F36A]/45 p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <SeriesPosterThumb title={series.name} posterPath={series.posterPath} />
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-base sm:text-lg text-[#F8F7F4] truncate">
                          {series.name}
                        </h3>
                        <p className="text-xs text-[#DDD6FE] font-heading">
                          {pickedSeasons.length} season{pickedSeasons.length === 1 ? '' : 's'} •{' '}
                          {epCount} episode{epCount === 1 ? '' : 's'} •{' '}
                          {formatRuntimeHours(minSum)} OTT
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSeries(series.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full ios-glass-btn text-[11px] font-heading font-semibold text-[#FF8FA8] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  {renderSeasonPicker(series)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!query.trim() && addedEntries.length === 0 && (
        <div className="text-center py-8 space-y-1.5">
          <Tv className="w-8 h-8 text-[#C4B5FD]/70 mx-auto" />
          <p className="text-sm text-white/75 font-heading">
            Search a series above and pick the seasons you completed in 2026.
          </p>
          <p className="text-xs text-white/50">
            Each completed season counts as +1 OTT watch, and all episode hours are added to your
            total OTT &amp; Wrapped hours.
          </p>
        </div>
      )}
    </section>
  );
}
