import type { WrappedReportData } from '../types/movie';

const VISITOR_ID_KEY = 'dbc_anon_visitor_id';
const SESSION_ID_KEY = 'dbc_anon_session_id';
const SESSION_SENT_KEY = 'dbc_anon_session_sent';
const JOURNEY_ID_KEY = 'dbc_anon_journey_id';
const JOURNEY_SENT_EVENTS_KEY = 'dbc_anon_journey_events';
const UTM_STORAGE_KEY = 'dbc_anon_utm';

export type AnalyticsEventType =
  | 'page_view'
  | 'session_started'
  | 'journey_started'
  | 'language_selection_completed'
  | 'theatre_selection_completed'
  | 'ott_selection_completed'
  | 'rewatch_selection_completed'
  | 'favourite_theatre_selected'
  | 'favourite_ott_selected'
  | 'top_five_completed'
  | 'ticket_price_completed'
  | 'report_generated'
  | 'report_slide_viewed'
  | 'story_downloaded'
  | 'share_clicked'
  | 'native_share_completed'
  | 'journey_restarted';

interface QueuedEvent {
  eventId: string;
  visitorId: string;
  sessionId: string;
  journeyId: string | null;
  eventType: AnalyticsEventType;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');

function safeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function readReferrerDomain(): string | null {
  try {
    if (!document.referrer) return null;
    const url = new URL(document.referrer);
    if (url.hostname === window.location.hostname) return null;
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function captureAndReadUtm(): {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const src = params.get('utm_source');
    const med = params.get('utm_medium');
    const camp = params.get('utm_campaign');
    if (src || med || camp) {
      const payload = { utmSource: src, utmMedium: med, utmCampaign: camp };
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
      return payload;
    }
    const stored = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as {
        utmSource: string | null;
        utmMedium: string | null;
        utmCampaign: string | null;
      };
    }
  } catch {
    // ignore storage errors
  }
  return { utmSource: null, utmMedium: null, utmCampaign: null };
}

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = safeUuid();
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return safeUuid();
  }
}

export function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = safeUuid();
      sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return safeUuid();
  }
}

export function getJourneyId(): string {
  try {
    let id = localStorage.getItem(JOURNEY_ID_KEY);
    if (!id) {
      id = safeUuid();
      localStorage.setItem(JOURNEY_ID_KEY, id);
    }
    return id;
  } catch {
    return safeUuid();
  }
}

export function startNewJourneyId(): string {
  const id = safeUuid();
  try {
    localStorage.setItem(JOURNEY_ID_KEY, id);
    localStorage.removeItem(JOURNEY_SENT_EVENTS_KEY);
  } catch {
    // ignore
  }
  return id;
}

let eventQueue: QueuedEvent[] = [];
let flushTimer: number | null = null;
let listenersBound = false;

function flushEvents(useBeacon = false): void {
  if (eventQueue.length === 0) return;
  const batch = eventQueue.slice(0, 25);
  eventQueue = eventQueue.slice(25);
  const body = JSON.stringify({ events: batch });
  const endpoint = `${API_BASE}/api/analytics/events`;

  try {
    if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
      return;
    }
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt user journey
  }
}

function bindLifecycleFlush(): void {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  window.addEventListener('pagehide', () => flushEvents(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushEvents(true);
  });
}

export function ensureAnalyticsSession(): void {
  if (typeof window === 'undefined') return;
  bindLifecycleFlush();
  const visitorId = getVisitorId();
  const sessionId = getSessionId();

  try {
    if (sessionStorage.getItem(SESSION_SENT_KEY) === '1') return;
    sessionStorage.setItem(SESSION_SENT_KEY, '1');
  } catch {
    // proceed
  }

  const utm = captureAndReadUtm();
  const referrerDomain = readReferrerDomain();
  const deviceType = getDeviceType();

  try {
    void fetch(`${API_BASE}/api/analytics/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId,
        sessionId,
        deviceType,
        referrerDomain,
        utmSource: utm.utmSource,
        utmMedium: utm.utmMedium,
        utmCampaign: utm.utmCampaign,
      }),
      keepalive: true,
    }).catch(() => {});
    trackEvent('session_started', { deviceType });
  } catch {
    // ignore
  }
}

export function trackEvent(
  eventType: AnalyticsEventType,
  metadata?: Record<string, unknown>,
  includeJourney = true
): void {
  if (typeof window === 'undefined') return;
  ensureAnalyticsSession();
  eventQueue.push({
    eventId: safeUuid(),
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    journeyId: includeJourney ? getJourneyId() : null,
    eventType,
    metadata,
    timestamp: new Date().toISOString(),
  });

  if (eventQueue.length >= 8) {
    flushEvents(false);
  } else if (flushTimer === null) {
    flushTimer = window.setTimeout(() => {
      flushTimer = null;
      flushEvents(false);
    }, 1500);
  }
}

export function trackEventOncePerJourney(
  dedupeKey: string,
  eventType: AnalyticsEventType,
  metadata?: Record<string, unknown>
): void {
  try {
    const raw = localStorage.getItem(JOURNEY_SENT_EVENTS_KEY);
    const sent = raw ? (JSON.parse(raw) as string[]) : [];
    if (sent.includes(dedupeKey)) return;
    sent.push(dedupeKey);
    localStorage.setItem(JOURNEY_SENT_EVENTS_KEY, JSON.stringify(sent));
  } catch {
    // proceed
  }
  trackEvent(eventType, metadata, true);
}

export function updateJourneyStage(
  stage: string,
  status: 'in_progress' | 'completed' | 'restarted' = 'in_progress'
): void {
  if (typeof window === 'undefined') return;
  ensureAnalyticsSession();
  try {
    void fetch(`${API_BASE}/api/analytics/journey`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        journeyId: getJourneyId(),
        status,
        currentStage: stage,
        catalogueVersion: '2026.1',
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function submitWrappedReportAnalytics(params: {
  report: WrappedReportData;
  movieCounts: Array<{ tmdbMovieId: number; theatreCount: number; ottCount: number }>;
  topFiveIds: number[];
}): void {
  if (typeof window === 'undefined') return;
  ensureAnalyticsSession();
  const { report, movieCounts, topFiveIds } = params;

  try {
    void fetch(`${API_BASE}/api/analytics/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        journeyId: getJourneyId(),
        userName: report.userName || null,
        totalUniqueMovies: report.totalWatched,
        theatreUniqueMovies: report.theatreUniqueMovies,
        ottUniqueMovies: report.ottUniqueMovies,
        bothPlatformMovies: report.bothTheatreAndOttCount,
        theatreViewings: report.theatreCount,
        ottViewings: report.ottCount,
        totalRewatches: report.totalRewatches,
        theatreMinutes: report.theatreKnownRuntimeMinutes,
        ottMinutes: report.ottKnownRuntimeMinutes,
        averageTicketPrice: report.ticketPrice,
        languagesCount: report.languageBreakdown.length,
        mostWatchedLanguage: report.topLanguage?.englishName ?? null,
        languageBreakdown: report.languageBreakdown.map((l) => ({
          code: l.code,
          englishName: l.englishName,
          count: l.count,
        })),
        favouriteTheatreMovieId: report.favouriteTheatreMovie?.id ?? null,
        favouriteOttMovieId: report.favouriteOttMovie?.id ?? null,
        mostRewatchedMovieId: report.topRewatchedMovie?.movie.id ?? null,
        topFiveMovieIds: topFiveIds.slice(0, 5),
        movieCounts: movieCounts.slice(0, 500),
        cinemaPersonality: report.personality.title,
        catalogueVersion: '2026.1',
      }),
      keepalive: true,
    })
      .then((res) => {
        if (!res.ok) {
          console.warn('Analytics report submission failed:', res.status);
        }
      })
      .catch((err) => {
        console.warn('Analytics report submission error:', err);
      });
  } catch {
    // ignore
  }
}
