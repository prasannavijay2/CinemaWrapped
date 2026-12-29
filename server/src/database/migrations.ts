export interface QueryRunner {
  driver: 'sqlite' | 'postgres';
  query<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<{ rowCount: number }>;
}

interface Migration {
  version: string;
  upPostgres: string[];
  upSqlite: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: '001_initial_catalogue',
    upPostgres: [
      `CREATE TABLE IF NOT EXISTS movies (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        original_title TEXT NOT NULL,
        original_language TEXT NOT NULL,
        release_date TEXT NOT NULL,
        poster_path TEXT,
        backdrop_path TEXT,
        overview TEXT NOT NULL DEFAULT '',
        popularity DOUBLE PRECISION NOT NULL DEFAULT 0,
        vote_average DOUBLE PRECISION NOT NULL DEFAULT 0,
        vote_count INTEGER NOT NULL DEFAULT 0,
        genre_ids TEXT NOT NULL DEFAULT '[]',
        runtime INTEGER,
        director TEXT,
        main_cast TEXT NOT NULL DEFAULT '[]',
        is_fixture BOOLEAN NOT NULL DEFAULT FALSE,
        needs_review BOOLEAN NOT NULL DEFAULT FALSE,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_movies_lang ON movies(original_language)`,
      `CREATE INDEX IF NOT EXISTS idx_movies_pop ON movies(popularity DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_movies_release ON movies(release_date DESC)`,
      `CREATE TABLE IF NOT EXISTS catalogue_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
    ],
    upSqlite: [
      `CREATE TABLE IF NOT EXISTS movies (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        original_title TEXT NOT NULL,
        original_language TEXT NOT NULL,
        release_date TEXT NOT NULL,
        poster_path TEXT,
        backdrop_path TEXT,
        overview TEXT NOT NULL DEFAULT '',
        popularity REAL NOT NULL DEFAULT 0,
        vote_average REAL NOT NULL DEFAULT 0,
        vote_count INTEGER NOT NULL DEFAULT 0,
        genre_ids TEXT NOT NULL DEFAULT '[]',
        runtime INTEGER,
        director TEXT,
        main_cast TEXT NOT NULL DEFAULT '[]',
        is_fixture INTEGER NOT NULL DEFAULT 0,
        needs_review INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_movies_lang ON movies(original_language)`,
      `CREATE INDEX IF NOT EXISTS idx_movies_pop ON movies(popularity DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_movies_release ON movies(release_date DESC)`,
      `CREATE TABLE IF NOT EXISTS catalogue_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
    ],
  },
  {
    version: '002_analytics_and_admin',
    upPostgres: [
      `CREATE TABLE IF NOT EXISTS visitors (
        id UUID PRIMARY KEY,
        first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        first_referrer_domain TEXT,
        first_utm_source TEXT,
        first_utm_campaign TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_visitors_first_seen ON visitors(first_seen_at DESC)`,
      `CREATE TABLE IF NOT EXISTS sessions (
        id UUID PRIMARY KEY,
        visitor_id UUID NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        device_type TEXT NOT NULL DEFAULT 'unknown',
        referrer_domain TEXT,
        utm_source TEXT,
        utm_medium TEXT,
        utm_campaign TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_visitor ON sessions(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC)`,
      `CREATE TABLE IF NOT EXISTS journeys (
        id UUID PRIMARY KEY,
        visitor_id UUID NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'in_progress',
        current_stage TEXT NOT NULL DEFAULT 'landing',
        started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        completed_at TIMESTAMPTZ,
        catalogue_version TEXT NOT NULL DEFAULT '2026.1'
      )`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_visitor ON journeys(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_session ON journeys(session_id)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_status ON journeys(status)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_started ON journeys(started_at DESC)`,
      `CREATE TABLE IF NOT EXISTS analytics_events (
        id UUID PRIMARY KEY,
        visitor_id UUID NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        journey_id UUID REFERENCES journeys(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_events_created ON analytics_events(created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(event_type)`,
      `CREATE INDEX IF NOT EXISTS idx_events_visitor ON analytics_events(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_events_session ON analytics_events(session_id)`,
      `CREATE INDEX IF NOT EXISTS idx_events_journey ON analytics_events(journey_id)`,
      `CREATE TABLE IF NOT EXISTS reports (
        id UUID PRIMARY KEY,
        journey_id UUID NOT NULL UNIQUE REFERENCES journeys(id) ON DELETE CASCADE,
        visitor_id UUID NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        total_unique_movies INTEGER NOT NULL DEFAULT 0,
        theatre_unique_movies INTEGER NOT NULL DEFAULT 0,
        ott_unique_movies INTEGER NOT NULL DEFAULT 0,
        both_platform_movies INTEGER NOT NULL DEFAULT 0,
        theatre_viewings INTEGER NOT NULL DEFAULT 0,
        ott_viewings INTEGER NOT NULL DEFAULT 0,
        total_viewings INTEGER NOT NULL DEFAULT 0,
        total_rewatches INTEGER NOT NULL DEFAULT 0,
        theatre_minutes INTEGER NOT NULL DEFAULT 0,
        ott_minutes INTEGER NOT NULL DEFAULT 0,
        total_minutes INTEGER NOT NULL DEFAULT 0,
        estimated_ticket_expense INTEGER NOT NULL DEFAULT 0,
        average_ticket_price INTEGER,
        languages_count INTEGER NOT NULL DEFAULT 0,
        most_watched_language TEXT,
        language_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
        favourite_theatre_movie_id INTEGER,
        favourite_ott_movie_id INTEGER,
        most_rewatched_movie_id INTEGER,
        cinema_personality TEXT NOT NULL,
        catalogue_version TEXT NOT NULL DEFAULT '2026.1',
        report_version TEXT NOT NULL DEFAULT '2026.v1',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_fav_theatre ON reports(favourite_theatre_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_fav_ott ON reports(favourite_ott_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_most_rewatched ON reports(most_rewatched_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_personality ON reports(cinema_personality)`,
      `CREATE TABLE IF NOT EXISTS report_favourites (
        id UUID PRIMARY KEY,
        report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
        tmdb_movie_id INTEGER NOT NULL,
        rank INTEGER,
        category TEXT NOT NULL DEFAULT 'top_five'
      )`,
      `CREATE INDEX IF NOT EXISTS idx_report_favs_report ON report_favourites(report_id)`,
      `CREATE INDEX IF NOT EXISTS idx_report_favs_movie ON report_favourites(tmdb_movie_id)`,
      `CREATE TABLE IF NOT EXISTS report_movie_counts (
        id UUID PRIMARY KEY,
        report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
        tmdb_movie_id INTEGER NOT NULL,
        theatre_count INTEGER NOT NULL DEFAULT 0,
        ott_count INTEGER NOT NULL DEFAULT 0,
        total_count INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE INDEX IF NOT EXISTS idx_report_counts_report ON report_movie_counts(report_id)`,
      `CREATE INDEX IF NOT EXISTS idx_report_counts_movie ON report_movie_counts(tmdb_movie_id)`,
      `CREATE TABLE IF NOT EXISTS admin_users (
        id UUID PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TIMESTAMPTZ,
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE TABLE IF NOT EXISTS admin_sessions (
        id TEXT PRIMARY KEY,
        admin_user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ,
        user_agent TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(admin_user_id)`,
      `CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id UUID PRIMARY KEY,
        admin_user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        relevant_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC)`,
    ],
    upSqlite: [
      `CREATE TABLE IF NOT EXISTS visitors (
        id TEXT PRIMARY KEY,
        first_seen_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        first_referrer_domain TEXT,
        first_utm_source TEXT,
        first_utm_campaign TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_visitors_first_seen ON visitors(first_seen_at DESC)`,
      `CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        started_at TEXT NOT NULL,
        last_activity_at TEXT NOT NULL,
        device_type TEXT NOT NULL DEFAULT 'unknown',
        referrer_domain TEXT,
        utm_source TEXT,
        utm_medium TEXT,
        utm_campaign TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_visitor ON sessions(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC)`,
      `CREATE TABLE IF NOT EXISTS journeys (
        id TEXT PRIMARY KEY,
        visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'in_progress',
        current_stage TEXT NOT NULL DEFAULT 'landing',
        started_at TEXT NOT NULL,
        completed_at TEXT,
        catalogue_version TEXT NOT NULL DEFAULT '2026.1'
      )`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_visitor ON journeys(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_session ON journeys(session_id)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_status ON journeys(status)`,
      `CREATE INDEX IF NOT EXISTS idx_journeys_started ON journeys(started_at DESC)`,
      `CREATE TABLE IF NOT EXISTS analytics_events (
        id TEXT PRIMARY KEY,
        visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        journey_id TEXT REFERENCES journeys(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_events_created ON analytics_events(created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(event_type)`,
      `CREATE INDEX IF NOT EXISTS idx_events_visitor ON analytics_events(visitor_id)`,
      `CREATE INDEX IF NOT EXISTS idx_events_session ON analytics_events(session_id)`,
      `CREATE INDEX IF NOT EXISTS idx_events_journey ON analytics_events(journey_id)`,
      `CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        journey_id TEXT NOT NULL UNIQUE REFERENCES journeys(id) ON DELETE CASCADE,
        visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
        total_unique_movies INTEGER NOT NULL DEFAULT 0,
        theatre_unique_movies INTEGER NOT NULL DEFAULT 0,
        ott_unique_movies INTEGER NOT NULL DEFAULT 0,
        both_platform_movies INTEGER NOT NULL DEFAULT 0,
        theatre_viewings INTEGER NOT NULL DEFAULT 0,
        ott_viewings INTEGER NOT NULL DEFAULT 0,
        total_viewings INTEGER NOT NULL DEFAULT 0,
        total_rewatches INTEGER NOT NULL DEFAULT 0,
        theatre_minutes INTEGER NOT NULL DEFAULT 0,
        ott_minutes INTEGER NOT NULL DEFAULT 0,
        total_minutes INTEGER NOT NULL DEFAULT 0,
        estimated_ticket_expense INTEGER NOT NULL DEFAULT 0,
        average_ticket_price INTEGER,
        languages_count INTEGER NOT NULL DEFAULT 0,
        most_watched_language TEXT,
        language_breakdown TEXT NOT NULL DEFAULT '[]',
        favourite_theatre_movie_id INTEGER,
        favourite_ott_movie_id INTEGER,
        most_rewatched_movie_id INTEGER,
        cinema_personality TEXT NOT NULL,
        catalogue_version TEXT NOT NULL DEFAULT '2026.1',
        report_version TEXT NOT NULL DEFAULT '2026.v1',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_fav_theatre ON reports(favourite_theatre_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_fav_ott ON reports(favourite_ott_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_most_rewatched ON reports(most_rewatched_movie_id)`,
      `CREATE INDEX IF NOT EXISTS idx_reports_personality ON reports(cinema_personality)`,
      `CREATE TABLE IF NOT EXISTS report_favourites (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
        tmdb_movie_id INTEGER NOT NULL,
        rank INTEGER,
        category TEXT NOT NULL DEFAULT 'top_five'
      )`,
      `CREATE INDEX IF NOT EXISTS idx_report_favs_report ON report_favourites(report_id)`,
      `CREATE INDEX IF NOT EXISTS idx_report_favs_movie ON report_favourites(tmdb_movie_id)`,
      `CREATE TABLE IF NOT EXISTS report_movie_counts (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
        tmdb_movie_id INTEGER NOT NULL,
        theatre_count INTEGER NOT NULL DEFAULT 0,
        ott_count INTEGER NOT NULL DEFAULT 0,
        total_count INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE INDEX IF NOT EXISTS idx_report_counts_report ON report_movie_counts(report_id)`,
      `CREATE INDEX IF NOT EXISTS idx_report_counts_movie ON report_movie_counts(tmdb_movie_id)`,
      `CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        is_active INTEGER NOT NULL DEFAULT 1,
        failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT,
        last_login_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS admin_sessions (
        id TEXT PRIMARY KEY,
        admin_user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(admin_user_id)`,
      `CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id TEXT PRIMARY KEY,
        admin_user_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        relevant_metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC)`,
    ],
  },
  {
    version: '002_add_report_user_name',
    upPostgres: [`ALTER TABLE reports ADD COLUMN IF NOT EXISTS user_name TEXT`],
    upSqlite: [`ALTER TABLE reports ADD COLUMN user_name TEXT`],
  },
];

export async function runMigrations(runner: QueryRunner): Promise<string[]> {
  await runner.execute(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )`
  );

  const existing = await runner.query<{ version: string }>('SELECT version FROM schema_migrations');
  const appliedSet = new Set(existing.map((r) => r.version));
  const newlyApplied: string[] = [];

  for (const migration of MIGRATIONS) {
    if (appliedSet.has(migration.version)) continue;
    const statements = runner.driver === 'postgres' ? migration.upPostgres : migration.upSqlite;
    for (const stmt of statements) {
      await runner.execute(stmt);
    }
    await runner.execute(
      `INSERT INTO schema_migrations (version, applied_at) VALUES ($1, $2) ON CONFLICT(version) DO NOTHING`,
      [migration.version, new Date().toISOString()]
    );
    newlyApplied.push(migration.version);
  }

  return newlyApplied;
}
