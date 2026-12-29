import type { DatabaseAdapter } from '../database/db.js';
import type { Movie } from '../types/movie.js';

export type DatePreset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'all' | 'custom';

export interface DateRangeFilter {
  preset: DatePreset;
  fromIso: string | null;
  toIso: string | null;
  prevFromIso: string | null;
  prevToIso: string | null;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getIstDayBoundsUtc(dateInUtc: Date): { startIso: string; endIso: string } {
  const istMillis = dateInUtc.getTime() + IST_OFFSET_MS;
  const istDate = new Date(istMillis);
  const y = istDate.getUTCFullYear();
  const m = istDate.getUTCMonth();
  const d = istDate.getUTCDate();
  const startUtc = new Date(Date.UTC(y, m, d, 0, 0, 0, 0) - IST_OFFSET_MS);
  const endUtc = new Date(Date.UTC(y, m, d, 23, 59, 59, 999) - IST_OFFSET_MS);
  return { startIso: startUtc.toISOString(), endIso: endUtc.toISOString() };
}

export function toIstDateKey(val: unknown): string {
  const dt = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(dt.getTime())) return '1970-01-01';
  const ist = new Date(dt.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export function toIstHour(val: unknown): number {
  const dt = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(dt.getTime())) return 0;
  const ist = new Date(dt.getTime() + IST_OFFSET_MS);
  return ist.getUTCHours();
}

function toIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? '');
}

export function resolveDateRange(
  presetRaw?: string,
  fromRaw?: string,
  toRaw?: string
): DateRangeFilter {
  const preset: DatePreset = (
    ['today', 'yesterday', '7d', '30d', 'month', 'all', 'custom'].includes(presetRaw ?? '')
      ? presetRaw
      : '30d'
  ) as DatePreset;

  const now = new Date();
  const todayBounds = getIstDayBoundsUtc(now);

  if (preset === 'all') {
    return { preset, fromIso: null, toIso: null, prevFromIso: null, prevToIso: null };
  }

  if (preset === 'today') {
    const yest = new Date(now.getTime() - 86_400_000);
    const yestBounds = getIstDayBoundsUtc(yest);
    return {
      preset,
      fromIso: todayBounds.startIso,
      toIso: todayBounds.endIso,
      prevFromIso: yestBounds.startIso,
      prevToIso: yestBounds.endIso,
    };
  }

  if (preset === 'yesterday') {
    const yest = new Date(now.getTime() - 86_400_000);
    const twoDays = new Date(now.getTime() - 2 * 86_400_000);
    const yestBounds = getIstDayBoundsUtc(yest);
    const prevBounds = getIstDayBoundsUtc(twoDays);
    return {
      preset,
      fromIso: yestBounds.startIso,
      toIso: yestBounds.endIso,
      prevFromIso: prevBounds.startIso,
      prevToIso: prevBounds.endIso,
    };
  }

  if (preset === 'month') {
    const istNow = new Date(now.getTime() + IST_OFFSET_MS);
    const monthStartUtc = new Date(
      Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), 1, 0, 0, 0, 0) - IST_OFFSET_MS
    );
    const spanMs = new Date(todayBounds.endIso).getTime() - monthStartUtc.getTime();
    return {
      preset,
      fromIso: monthStartUtc.toISOString(),
      toIso: todayBounds.endIso,
      prevFromIso: new Date(monthStartUtc.getTime() - spanMs).toISOString(),
      prevToIso: new Date(monthStartUtc.getTime() - 1).toISOString(),
    };
  }

  if (preset === 'custom' && fromRaw && toRaw) {
    const fromDate = new Date(`${fromRaw}T00:00:00+05:30`);
    const toDate = new Date(`${toRaw}T23:59:59.999+05:30`);
    if (!Number.isNaN(fromDate.getTime()) && !Number.isNaN(toDate.getTime()) && fromDate <= toDate) {
      const span = toDate.getTime() - fromDate.getTime() + 1;
      return {
        preset,
        fromIso: fromDate.toISOString(),
        toIso: toDate.toISOString(),
        prevFromIso: new Date(fromDate.getTime() - span).toISOString(),
        prevToIso: new Date(fromDate.getTime() - 1).toISOString(),
      };
    }
  }

  const days = preset === '7d' ? 7 : 30;
  const startDay = new Date(now.getTime() - (days - 1) * 86_400_000);
  const startBounds = getIstDayBoundsUtc(startDay);
  const span = new Date(todayBounds.endIso).getTime() - new Date(startBounds.startIso).getTime() + 1;
  return {
    preset: days === 7 ? '7d' : '30d',
    fromIso: startBounds.startIso,
    toIso: todayBounds.endIso,
    prevFromIso: new Date(new Date(startBounds.startIso).getTime() - span).toISOString(),
    prevToIso: new Date(new Date(startBounds.startIso).getTime() - 1).toISOString(),
  };
}

function buildRangeClause(column: string, fromIso: string | null, toIso: string | null): {
  clause: string;
  params: unknown[];
} {
  if (!fromIso || !toIso) {
    return { clause: '1=1', params: [] };
  }
  return { clause: `${column} >= $1 AND ${column} <= $2`, params: [fromIso, toIso] };
}

function classifyReferrer(refDomain: string | null, utmSource: string | null): string {
  const src = `${utmSource ?? ''} ${refDomain ?? ''}`.toLowerCase();
  if (!src.trim()) return 'Direct / Unknown';
  if (src.includes('instagram') || src.includes('ig.me') || src.includes('l.instagram')) return 'Instagram';
  if (src.includes('youtube') || src.includes('youtu.be')) return 'YouTube';
  if (src.includes('whatsapp') || src.includes('wa.me')) return 'WhatsApp';
  return 'Other Referrals';
}

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

function csvSafeCell(val: unknown): string {
  const s = String(val ?? '');
  const escaped = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${escaped.replace(/"/g, '""')}"`;
}

interface ReportRow extends Record<string, unknown> {
  id: string;
  journey_id: string;
  visitor_id: string;
  total_unique_movies: number;
  theatre_unique_movies: number;
  ott_unique_movies: number;
  both_platform_movies: number;
  theatre_viewings: number;
  ott_viewings: number;
  total_viewings: number;
  total_rewatches: number;
  theatre_minutes: number;
  ott_minutes: number;
  total_minutes: number;
  estimated_ticket_expense: number;
  average_ticket_price: number | null;
  languages_count: number;
  most_watched_language: string | null;
  language_breakdown: unknown;
  favourite_theatre_movie_id: number | null;
  favourite_ott_movie_id: number | null;
  most_rewatched_movie_id: number | null;
  cinema_personality: string;
  user_name?: string | null;
  created_at: unknown;
}

export function createAdminAnalyticsService(db: DatabaseAdapter) {
  async function getOverviewStatsForWindow(fromIso: string | null, toIso: string | null) {
    const sRange = buildRangeClause('started_at', fromIso, toIso);
    const jRange = buildRangeClause('started_at', fromIso, toIso);
    const eRange = buildRangeClause('created_at', fromIso, toIso);
    const rRange = buildRangeClause('created_at', fromIso, toIso);

    const [sessAgg] = await db.query<{ unique_visitors: number; total_sessions: number }>(
      `SELECT COUNT(DISTINCT visitor_id) AS unique_visitors, COUNT(*) AS total_sessions FROM sessions WHERE ${sRange.clause}`,
      sRange.params
    );
    const [journeyAgg] = await db.query<{ started: number; completed: number }>(
      `SELECT COUNT(*) AS started, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed FROM journeys WHERE ${jRange.clause}`,
      jRange.params
    );
    const [eventAgg] = await db.query<{ downloads: number; shares: number }>(
      `SELECT
        SUM(CASE WHEN event_type = 'story_downloaded' THEN 1 ELSE 0 END) AS downloads,
        SUM(CASE WHEN event_type = 'share_clicked' THEN 1 ELSE 0 END) AS shares
       FROM analytics_events WHERE ${eRange.clause}`,
      eRange.params
    );
    const [repAgg] = await db.query<{
      reports_count: number;
      avg_movies: number | null;
      avg_theatre: number | null;
      avg_ott: number | null;
      avg_minutes: number | null;
      avg_spend: number | null;
    }>(
      `SELECT
        COUNT(*) AS reports_count,
        AVG(total_unique_movies) AS avg_movies,
        AVG(theatre_viewings) AS avg_theatre,
        AVG(ott_viewings) AS avg_ott,
        AVG(total_minutes) AS avg_minutes,
        AVG(CASE WHEN average_ticket_price IS NOT NULL AND average_ticket_price > 0 THEN estimated_ticket_expense END) AS avg_spend
       FROM reports WHERE ${rRange.clause}`,
      rRange.params
    );

    const journeysStarted = Number(journeyAgg?.started ?? 0);
    const completedJourneys = Number(journeyAgg?.completed ?? 0);

    return {
      uniqueVisitors: Number(sessAgg?.unique_visitors ?? 0),
      totalSessions: Number(sessAgg?.total_sessions ?? 0),
      journeysStarted,
      completedJourneys,
      reportsGenerated: Number(repAgg?.reports_count ?? 0),
      storyDownloads: Number(eventAgg?.downloads ?? 0),
      shareClicks: Number(eventAgg?.shares ?? 0),
      completionRate: pct(completedJourneys, journeysStarted),
      avgMoviesWatched: Math.round(Number(repAgg?.avg_movies ?? 0) * 10) / 10,
      avgTheatreWatched: Math.round(Number(repAgg?.avg_theatre ?? 0) * 10) / 10,
      avgOttWatched: Math.round(Number(repAgg?.avg_ott ?? 0) * 10) / 10,
      avgEstimatedHours: Math.round((Number(repAgg?.avg_minutes ?? 0) / 60) * 10) / 10,
      avgTheatreSpend: Math.round(Number(repAgg?.avg_spend ?? 0)),
    };
  }

  return {
    async getDashboard(range: DateRangeFilter) {
      const now = new Date();
      const todayBounds = getIstDayBoundsUtc(now);
      const yestBounds = getIstDayBoundsUtc(new Date(now.getTime() - 86_400_000));

      const [todayRow] = await db.query<{ c: number }>(
        'SELECT COUNT(DISTINCT visitor_id) AS c FROM sessions WHERE started_at >= $1 AND started_at <= $2',
        [todayBounds.startIso, todayBounds.endIso]
      );
      const [yestRow] = await db.query<{ c: number }>(
        'SELECT COUNT(DISTINCT visitor_id) AS c FROM sessions WHERE started_at >= $1 AND started_at <= $2',
        [yestBounds.startIso, yestBounds.endIso]
      );

      const current = await getOverviewStatsForWindow(range.fromIso, range.toIso);
      const previous =
        range.prevFromIso && range.prevToIso
          ? await getOverviewStatsForWindow(range.prevFromIso, range.prevToIso)
          : null;

      return {
        timezone: 'Asia/Kolkata',
        range,
        todayVisitors: Number(todayRow?.c ?? 0),
        yesterdayVisitors: Number(yestRow?.c ?? 0),
        metrics: current,
        previousMetrics: previous,
      };
    },

    async getEngagementAndFunnel(range: DateRangeFilter) {
      const sRange = buildRangeClause('started_at', range.fromIso, range.toIso);
      const jRange = buildRangeClause('started_at', range.fromIso, range.toIso);
      const eRange = buildRangeClause('created_at', range.fromIso, range.toIso);

      const sessions = await db.query<{ visitor_id: string; started_at: unknown }>(
        `SELECT visitor_id, started_at FROM sessions WHERE ${sRange.clause}`,
        sRange.params
      );
      const journeys = await db.query<{
        id: string;
        visitor_id: string;
        status: string;
        started_at: unknown;
        completed_at: unknown;
      }>(
        `SELECT id, visitor_id, status, started_at, completed_at FROM journeys WHERE ${jRange.clause}`,
        jRange.params
      );
      const events = await db.query<{
        visitor_id: string;
        journey_id: string | null;
        event_type: string;
        created_at: unknown;
      }>(
        `SELECT visitor_id, journey_id, event_type, created_at FROM analytics_events WHERE ${eRange.clause}`,
        eRange.params
      );

      const dayMap = new Map<
        string,
        {
          date: string;
          visitors: Set<string>;
          sessions: number;
          journeysStarted: number;
          reportsCompleted: number;
          downloads: number;
          shares: number;
        }
      >();

      const ensureDay = (d: string) => {
        if (!dayMap.has(d)) {
          dayMap.set(d, {
            date: d,
            visitors: new Set(),
            sessions: 0,
            journeysStarted: 0,
            reportsCompleted: 0,
            downloads: 0,
            shares: 0,
          });
        }
        return dayMap.get(d)!;
      };

      const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({
        hour: `${String(hour).padStart(2, '0')}:00`,
        sessions: 0,
      }));

      const visitorSessionCount = new Map<string, number>();
      for (const s of sessions) {
        const d = toIstDateKey(s.started_at);
        const entry = ensureDay(d);
        entry.visitors.add(s.visitor_id);
        entry.sessions += 1;
        hourlyCounts[toIstHour(s.started_at)].sessions += 1;
        visitorSessionCount.set(s.visitor_id, (visitorSessionCount.get(s.visitor_id) ?? 0) + 1);
      }

      const durationsSec: number[] = [];
      for (const j of journeys) {
        ensureDay(toIstDateKey(j.started_at)).journeysStarted += 1;
        if (j.status === 'completed' && j.completed_at) {
          ensureDay(toIstDateKey(j.completed_at)).reportsCompleted += 1;
          const startMs = new Date(toIso(j.started_at)).getTime();
          const endMs = new Date(toIso(j.completed_at)).getTime();
          if (endMs >= startMs && endMs - startMs < 4 * 3600 * 1000) {
            durationsSec.push((endMs - startMs) / 1000);
          }
        }
      }

      const stageSets = {
        landing: new Set<string>(),
        journeyStarted: new Set<string>(),
        moviesSelected: new Set<string>(),
        favouritesSelected: new Set<string>(),
        reportGenerated: new Set<string>(),
        engagedShareOrDownload: new Set<string>(),
      };

      for (const s of sessions) {
        stageSets.landing.add(s.visitor_id);
      }
      for (const j of journeys) {
        stageSets.journeyStarted.add(j.visitor_id);
        if (j.status === 'completed') stageSets.reportGenerated.add(j.visitor_id);
      }
      for (const ev of events) {
        const day = ensureDay(toIstDateKey(ev.created_at));
        if (ev.event_type === 'story_downloaded') day.downloads += 1;
        if (ev.event_type === 'share_clicked') day.shares += 1;

        if (ev.event_type === 'page_view') stageSets.landing.add(ev.visitor_id);
        if (ev.event_type === 'journey_started') stageSets.journeyStarted.add(ev.visitor_id);
        if (
          ev.event_type === 'theatre_selection_completed' ||
          ev.event_type === 'ott_selection_completed' ||
          ev.event_type === 'language_selection_completed'
        ) {
          stageSets.moviesSelected.add(ev.visitor_id);
        }
        if (
          ev.event_type === 'favourite_theatre_selected' ||
          ev.event_type === 'favourite_ott_selected' ||
          ev.event_type === 'top_five_completed'
        ) {
          stageSets.favouritesSelected.add(ev.visitor_id);
        }
        if (ev.event_type === 'report_generated') stageSets.reportGenerated.add(ev.visitor_id);
        if (
          ev.event_type === 'story_downloaded' ||
          ev.event_type === 'share_clicked' ||
          ev.event_type === 'native_share_completed'
        ) {
          stageSets.engagedShareOrDownload.add(ev.visitor_id);
        }
      }

      const returningVisitors = Array.from(visitorSessionCount.values()).filter((c) => c > 1).length;
      const avgDurationSeconds =
        durationsSec.length > 0
          ? Math.round(durationsSec.reduce((a, b) => a + b, 0) / durationsSec.length)
          : null;

      const daily = Array.from(dayMap.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((d) => ({
          date: d.date,
          uniqueVisitors: d.visitors.size,
          sessions: d.sessions,
          journeysStarted: d.journeysStarted,
          reportsCompleted: d.reportsCompleted,
          downloads: d.downloads,
          shares: d.shares,
        }));

      const totalLanding = Math.max(stageSets.landing.size, stageSets.journeyStarted.size);
      const rawFunnel = [
        { stage: 'Landing Visited', visitors: totalLanding },
        { stage: 'Journey Started', visitors: stageSets.journeyStarted.size },
        { stage: 'Movie Selection Completed', visitors: stageSets.moviesSelected.size },
        { stage: 'Favourites Selected', visitors: stageSets.favouritesSelected.size },
        { stage: 'Report Generated', visitors: stageSets.reportGenerated.size },
        { stage: 'Downloaded / Share Clicked', visitors: stageSets.engagedShareOrDownload.size },
      ];

      const funnel = rawFunnel.map((step, i) => {
        const prev = i === 0 ? step.visitors : rawFunnel[i - 1].visitors;
        return {
          stage: step.stage,
          visitors: step.visitors,
          conversionFromStartPct: pct(step.visitors, totalLanding),
          stepConversionPct: i === 0 ? 100 : pct(step.visitors, prev),
          dropOffPct: i === 0 ? 0 : Math.max(0, Math.round((100 - pct(step.visitors, prev)) * 10) / 10),
        };
      });

      return {
        daily,
        hourly: hourlyCounts,
        returningVisitors,
        avgDurationSeconds,
        funnel,
      };
    },

    async getMovieAnalytics(range: DateRangeFilter, languageFilter?: string) {
      const allMovies = await db.getAllMovies();
      const movieMap = new Map<number, Movie>(allMovies.map((m) => [m.id, m]));

      const rRange = buildRangeClause('r.created_at', range.fromIso, range.toIso);
      const countsRows = await db.query<{
        tmdb_movie_id: number;
        theatre_total: number;
        ott_total: number;
        total_watches: number;
        rewatch_watches: number;
      }>(
        `SELECT rmc.tmdb_movie_id,
                SUM(rmc.theatre_count) AS theatre_total,
                SUM(rmc.ott_count) AS ott_total,
                SUM(rmc.total_count) AS total_watches,
                SUM(CASE WHEN rmc.total_count > 1 THEN rmc.total_count - 1 ELSE 0 END) AS rewatch_watches
         FROM report_movie_counts rmc
         JOIN reports r ON r.id = rmc.report_id
         WHERE ${rRange.clause}
         GROUP BY rmc.tmdb_movie_id`,
        rRange.params
      );

      const reports = await db.query<ReportRow>(
        `SELECT * FROM reports r WHERE ${rRange.clause}`,
        rRange.params
      );

      const favRows = await db.query<{
        tmdb_movie_id: number;
        rank: number | null;
      }>(
        `SELECT rf.tmdb_movie_id, rf.rank
         FROM report_favourites rf
         JOIN reports r ON r.id = rf.report_id
         WHERE ${rRange.clause}`,
        rRange.params
      );

      const enrichMovie = (id: number, count: number) => {
        const m = movieMap.get(id);
        if (languageFilter && m && m.originalLanguage !== languageFilter) return null;
        return {
          tmdbId: id,
          title: m?.title ?? `TMDB #${id}`,
          originalLanguage: m?.originalLanguage ?? 'unknown',
          posterPath: m?.posterPath ?? null,
          count,
        };
      };

      const filterSortTop20 = (items: Array<{ tmdbId: number; count: number }>) =>
        items
          .filter((x) => x.count > 0)
          .map((x) => enrichMovie(x.tmdbId, x.count))
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .sort((a, b) => b.count - a.count)
          .slice(0, 20);

      const topWatched = filterSortTop20(
        countsRows.map((c) => ({ tmdbId: Number(c.tmdb_movie_id), count: Number(c.total_watches) }))
      );
      const topTheatre = filterSortTop20(
        countsRows.map((c) => ({ tmdbId: Number(c.tmdb_movie_id), count: Number(c.theatre_total) }))
      );
      const topOtt = filterSortTop20(
        countsRows.map((c) => ({ tmdbId: Number(c.tmdb_movie_id), count: Number(c.ott_total) }))
      );
      const topRewatched = filterSortTop20(
        countsRows.map((c) => ({ tmdbId: Number(c.tmdb_movie_id), count: Number(c.rewatch_watches) }))
      );

      const favTheatreMap = new Map<number, number>();
      const favOttMap = new Map<number, number>();
      const overallFavMap = new Map<number, number>();
      const rankOneMap = new Map<number, number>();
      const langTotals = new Map<string, number>();
      const personalityMap = new Map<string, number>();
      let theatreSum = 0;
      let ottSum = 0;

      for (const r of reports) {
        theatreSum += Number(r.theatre_viewings ?? 0);
        ottSum += Number(r.ott_viewings ?? 0);
        if (r.favourite_theatre_movie_id) {
          const id = Number(r.favourite_theatre_movie_id);
          favTheatreMap.set(id, (favTheatreMap.get(id) ?? 0) + 1);
        }
        if (r.favourite_ott_movie_id) {
          const id = Number(r.favourite_ott_movie_id);
          favOttMap.set(id, (favOttMap.get(id) ?? 0) + 1);
        }
        personalityMap.set(r.cinema_personality, (personalityMap.get(r.cinema_personality) ?? 0) + 1);
        try {
          const parsedLangs =
            typeof r.language_breakdown === 'string'
              ? (JSON.parse(r.language_breakdown) as Array<{ englishName: string; count: number }>)
              : (r.language_breakdown as Array<{ englishName: string; count: number }>);
          for (const l of parsedLangs ?? []) {
            langTotals.set(l.englishName, (langTotals.get(l.englishName) ?? 0) + Number(l.count ?? 0));
          }
        } catch {
          // ignore
        }
      }

      for (const f of favRows) {
        const id = Number(f.tmdb_movie_id);
        overallFavMap.set(id, (overallFavMap.get(id) ?? 0) + 1);
        if (Number(f.rank) === 1) {
          rankOneMap.set(id, (rankOneMap.get(id) ?? 0) + 1);
        }
      }

      return {
        topWatched,
        topTheatre,
        topOtt,
        topRewatched,
        topFavouriteTheatre: filterSortTop20(
          Array.from(favTheatreMap.entries()).map(([tmdbId, count]) => ({ tmdbId, count }))
        ),
        topFavouriteOtt: filterSortTop20(
          Array.from(favOttMap.entries()).map(([tmdbId, count]) => ({ tmdbId, count }))
        ),
        topOverallFavourites: filterSortTop20(
          Array.from(overallFavMap.entries()).map(([tmdbId, count]) => ({ tmdbId, count }))
        ),
        topNumberOneRanked: filterSortTop20(
          Array.from(rankOneMap.entries()).map(([tmdbId, count]) => ({ tmdbId, count }))
        ),
        languageDistribution: Array.from(langTotals.entries())
          .map(([language, count]) => ({ language, count }))
          .sort((a, b) => b.count - a.count),
        platformSplit: {
          theatreViewings: theatreSum,
          ottViewings: ottSum,
          theatrePct: pct(theatreSum, theatreSum + ottSum),
          ottPct: pct(ottSum, theatreSum + ottSum),
        },
        personalities: Array.from(personalityMap.entries())
          .map(([personality, count]) => ({ personality, count }))
          .sort((a, b) => b.count - a.count),
      };
    },

    async getReportsAnalytics(range: DateRangeFilter, page = 1, pageSize = 20) {
      const rRange = buildRangeClause('created_at', range.fromIso, range.toIso);
      const rows = await db.query<ReportRow>(
        `SELECT * FROM reports WHERE ${rRange.clause} ORDER BY created_at DESC`,
        rRange.params
      );

      const counts = rows.map((r) => Number(r.total_unique_movies ?? 0)).sort((a, b) => a - b);
      const totalReports = rows.length;
      const medianMovies =
        counts.length === 0
          ? 0
          : counts.length % 2 === 1
            ? counts[Math.floor(counts.length / 2)]
            : Math.round(((counts[counts.length / 2 - 1] + counts[counts.length / 2]) / 2) * 10) / 10;

      const avg = (fn: (r: ReportRow) => number) =>
        totalReports > 0
          ? Math.round((rows.reduce((acc, r) => acc + fn(r), 0) / totalReports) * 10) / 10
          : 0;

      const buckets = [
        { label: '1–5', min: 1, max: 5, count: 0 },
        { label: '6–15', min: 6, max: 15, count: 0 },
        { label: '16–30', min: 16, max: 30, count: 0 },
        { label: '31–60', min: 31, max: 60, count: 0 },
        { label: '61+', min: 61, max: 9999, count: 0 },
      ];
      for (const c of counts) {
        const b = buckets.find((x) => c >= x.min && c <= x.max);
        if (b) b.count += 1;
      }

      const startIdx = (page - 1) * pageSize;
      const paged = rows.slice(startIdx, startIdx + pageSize).map((r) => ({
        id: r.id,
        userName: r.user_name ?? null,
        createdAtIst: toIso(r.created_at),
        totalUniqueMovies: Number(r.total_unique_movies),
        theatreViewings: Number(r.theatre_viewings),
        ottViewings: Number(r.ott_viewings),
        totalRewatches: Number(r.total_rewatches),
        totalHours: Math.round((Number(r.total_minutes) / 60) * 10) / 10,
        estimatedTicketExpense: Number(r.estimated_ticket_expense),
        mostWatchedLanguage: r.most_watched_language,
        cinemaPersonality: r.cinema_personality,
      }));

      return {
        summary: {
          completedReports: totalReports,
          averageMoviesWatched: avg((r) => Number(r.total_unique_movies)),
          medianMoviesWatched: medianMovies,
          highestMovieCount: counts.length > 0 ? counts[counts.length - 1] : 0,
          averageTheatreVisits: avg((r) => Number(r.theatre_viewings)),
          averageOttViewings: avg((r) => Number(r.ott_viewings)),
          averageRewatches: avg((r) => Number(r.total_rewatches)),
          totalEstimatedTicketSpend: rows.reduce(
            (acc, r) => acc + Number(r.estimated_ticket_expense ?? 0),
            0
          ),
          totalEstimatedWatchHours: Math.round(
            rows.reduce((acc, r) => acc + Number(r.total_minutes ?? 0), 0) / 60
          ),
        },
        distribution: buckets.map(({ label, count }) => ({ label, count })),
        pagination: {
          page,
          pageSize,
          total: totalReports,
          totalPages: Math.max(1, Math.ceil(totalReports / pageSize)),
        },
        records: paged,
      };
    },

    async getTrafficAnalytics(range: DateRangeFilter) {
      const sRange = buildRangeClause('started_at', range.fromIso, range.toIso);
      const sessions = await db.query<{
        visitor_id: string;
        device_type: string;
        referrer_domain: string | null;
        utm_source: string | null;
        utm_medium: string | null;
        utm_campaign: string | null;
      }>(
        `SELECT visitor_id, device_type, referrer_domain, utm_source, utm_medium, utm_campaign
         FROM sessions WHERE ${sRange.clause}`,
        sRange.params
      );

      const sourceMap = new Map<string, number>();
      const deviceMap = new Map<string, number>();
      const campaignMap = new Map<
        string,
        { source: string; medium: string; campaign: string; sessions: number; visitors: Set<string> }
      >();

      for (const s of sessions) {
        const channel = classifyReferrer(s.referrer_domain, s.utm_source);
        sourceMap.set(channel, (sourceMap.get(channel) ?? 0) + 1);
        const dev = s.device_type || 'unknown';
        deviceMap.set(dev, (deviceMap.get(dev) ?? 0) + 1);

        if (s.utm_source || s.utm_campaign) {
          const key = `${s.utm_source ?? 'direct'}|${s.utm_medium ?? '-'}|${s.utm_campaign ?? '-'}`;
          if (!campaignMap.has(key)) {
            campaignMap.set(key, {
              source: s.utm_source ?? 'direct',
              medium: s.utm_medium ?? '-',
              campaign: s.utm_campaign ?? '-',
              sessions: 0,
              visitors: new Set(),
            });
          }
          const c = campaignMap.get(key)!;
          c.sessions += 1;
          c.visitors.add(s.visitor_id);
        }
      }

      const total = sessions.length;
      return {
        totalSessions: total,
        channels: ['Instagram', 'YouTube', 'WhatsApp', 'Direct / Unknown', 'Other Referrals'].map(
          (channel) => {
            const count = sourceMap.get(channel) ?? 0;
            return { channel, sessions: count, percentage: pct(count, total) };
          }
        ),
        devices: Array.from(deviceMap.entries()).map(([device, count]) => ({
          device,
          sessions: count,
          percentage: pct(count, total),
        })),
        campaigns: Array.from(campaignMap.values())
          .map((c) => ({
            source: c.source,
            medium: c.medium,
            campaign: c.campaign,
            sessions: c.sessions,
            uniqueVisitors: c.visitors.size,
          }))
          .sort((a, b) => b.sessions - a.sessions),
      };
    },

    async exportCsv(range: DateRangeFilter) {
      const rRange = buildRangeClause('created_at', range.fromIso, range.toIso);
      const rows = await db.query<ReportRow>(
        `SELECT * FROM reports WHERE ${rRange.clause} ORDER BY created_at DESC`,
        rRange.params
      );

      const headers = [
        'Report ID',
        'User Name',
        'Created At (UTC)',
        'Total Unique Movies',
        'Theatre Viewings',
        'OTT Viewings',
        'Total Rewatches',
        'Total Minutes',
        'Estimated Ticket Expense (INR)',
        'Most Watched Language',
        'Cinema Personality',
      ];
      const lines = [
        headers.map(csvSafeCell).join(','),
        ...rows.map((r) =>
          [
            r.id,
            r.user_name ?? 'Anonymous',
            toIso(r.created_at),
            r.total_unique_movies,
            r.theatre_viewings,
            r.ott_viewings,
            r.total_rewatches,
            r.total_minutes,
            r.estimated_ticket_expense,
            r.most_watched_language ?? '',
            r.cinema_personality,
          ]
            .map(csvSafeCell)
            .join(',')
        ),
      ];
      return lines.join('\n');
    },
  };
}
