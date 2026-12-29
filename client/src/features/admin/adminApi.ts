export type AdminDatePreset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'all' | 'custom';

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  lastLoginAt: string | null;
  csrfToken: string;
}

export interface AdminDateQuery {
  preset: AdminDatePreset;
  from?: string;
  to?: string;
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');

// Kept strictly in memory — never in localStorage
let inMemoryCsrfToken = '';

export function setAdminCsrfToken(token: string) {
  inMemoryCsrfToken = token;
}

function buildRangeQuery(q: AdminDateQuery, extra?: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  params.set('preset', q.preset);
  if (q.preset === 'custom' && q.from && q.to) {
    params.set('from', q.from);
    params.set('to', q.to);
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
  }
  return params.toString();
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (method !== 'GET' && inMemoryCsrfToken) {
    headers['x-csrf-token'] = inMemoryCsrfToken;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    const err = new Error(body.error ?? `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}

export const adminApi = {
  async login(email: string, password: string): Promise<AdminUser> {
    const res = await adminFetch<{ admin: AdminUser }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    inMemoryCsrfToken = res.admin.csrfToken;
    return res.admin;
  },

  async me(): Promise<AdminUser> {
    const res = await adminFetch<{ admin: AdminUser }>('/api/admin/auth/me');
    inMemoryCsrfToken = res.admin.csrfToken;
    return res.admin;
  },

  async logout(): Promise<void> {
    await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    inMemoryCsrfToken = '';
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await adminFetch('/api/admin/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async revokeOtherSessions(): Promise<{ revoked: number }> {
    return adminFetch('/api/admin/auth/revoke-sessions', { method: 'POST' });
  },

  getDashboard(q: AdminDateQuery) {
    return adminFetch<{
      timezone: string;
      todayVisitors: number;
      yesterdayVisitors: number;
      metrics: {
        uniqueVisitors: number;
        totalSessions: number;
        journeysStarted: number;
        completedJourneys: number;
        reportsGenerated: number;
        storyDownloads: number;
        shareClicks: number;
        completionRate: number;
        avgMoviesWatched: number;
        avgTheatreWatched: number;
        avgOttWatched: number;
        avgEstimatedHours: number;
        avgTheatreSpend: number;
      };
      previousMetrics: {
        uniqueVisitors: number;
        totalSessions: number;
        journeysStarted: number;
        completedJourneys: number;
        reportsGenerated: number;
        storyDownloads: number;
        shareClicks: number;
        completionRate: number;
      } | null;
    }>(`/api/admin/dashboard?${buildRangeQuery(q)}`);
  },

  getFunnelAndEngagement(q: AdminDateQuery) {
    return adminFetch<{
      daily: Array<{
        date: string;
        uniqueVisitors: number;
        sessions: number;
        journeysStarted: number;
        reportsCompleted: number;
        downloads: number;
        shares: number;
      }>;
      hourly: Array<{ hour: string; sessions: number }>;
      returningVisitors: number;
      avgDurationSeconds: number | null;
      funnel: Array<{
        stage: string;
        visitors: number;
        conversionFromStartPct: number;
        stepConversionPct: number;
        dropOffPct: number;
      }>;
    }>(`/api/admin/analytics/funnel?${buildRangeQuery(q)}`);
  },

  getMovies(q: AdminDateQuery, language?: string) {
    return adminFetch<{
      topWatched: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topTheatre: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topOtt: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topRewatched: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topFavouriteTheatre: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topFavouriteOtt: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topOverallFavourites: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      topNumberOneRanked: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
      languageDistribution: Array<{ language: string; count: number }>;
      platformSplit: {
        theatreViewings: number;
        ottViewings: number;
        theatrePct: number;
        ottPct: number;
      };
      personalities: Array<{ personality: string; count: number }>;
    }>(`/api/admin/analytics/movies?${buildRangeQuery(q, { language })}`);
  },

  getReports(q: AdminDateQuery, page = 1) {
    return adminFetch<{
      summary: {
        completedReports: number;
        averageMoviesWatched: number;
        medianMoviesWatched: number;
        highestMovieCount: number;
        averageTheatreVisits: number;
        averageOttViewings: number;
        averageRewatches: number;
        totalEstimatedTicketSpend: number;
        totalEstimatedWatchHours: number;
      };
      distribution: Array<{ label: string; count: number }>;
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
      records: Array<{
        id: string;
        userName: string | null;
        createdAtIst: string;
        totalUniqueMovies: number;
        theatreViewings: number;
        ottViewings: number;
        totalRewatches: number;
        totalHours: number;
        estimatedTicketExpense: number;
        mostWatchedLanguage: string | null;
        cinemaPersonality: string;
      }>;
    }>(`/api/admin/analytics/reports?${buildRangeQuery(q, { page, pageSize: 20 })}`);
  },

  getTraffic(q: AdminDateQuery) {
    return adminFetch<{
      totalSessions: number;
      channels: Array<{ channel: string; sessions: number; percentage: number }>;
      devices: Array<{ device: string; sessions: number; percentage: number }>;
      campaigns: Array<{
        source: string;
        medium: string;
        campaign: string;
        sessions: number;
        uniqueVisitors: number;
      }>;
    }>(`/api/admin/analytics/traffic?${buildRangeQuery(q)}`);
  },

  getAuditLogs() {
    return adminFetch<{
      logs: Array<{ id: string; action: string; relevant_metadata: unknown; created_at: string }>;
    }>('/api/admin/audit-logs');
  },

  getExportCsvUrl(q: AdminDateQuery): string {
    return `${API_BASE}/api/admin/export?${buildRangeQuery(q)}`;
  },
};
