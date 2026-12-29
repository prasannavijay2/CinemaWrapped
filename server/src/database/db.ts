import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { Pool, type PoolConfig } from 'pg';
import { env } from '../config/env.js';
import type { CatalogueMode, Movie } from '../types/movie.js';
import { runMigrations, type QueryRunner } from './migrations.js';

interface MovieRow {
  id: number;
  title: string;
  original_title: string;
  original_language: string;
  release_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  genre_ids: string;
  runtime: number | null;
  director: string | null;
  main_cast: string;
  is_fixture: number | boolean;
  needs_review: number | boolean;
  updated_at: string;
}

function rowToMovie(row: MovieRow): Movie {
  let genreIds: number[] = [];
  let mainCast: string[] = [];
  try {
    genreIds = JSON.parse(row.genre_ids || '[]');
  } catch {
    genreIds = [];
  }
  try {
    mainCast = JSON.parse(row.main_cast || '[]');
  } catch {
    mainCast = [];
  }
  return {
    id: Number(row.id),
    title: row.title,
    originalTitle: row.original_title,
    originalLanguage: row.original_language,
    releaseDate: row.release_date,
    posterPath: row.poster_path,
    backdropPath: row.backdrop_path,
    overview: row.overview,
    popularity: Number(row.popularity),
    voteAverage: Number(row.vote_average),
    voteCount: Number(row.vote_count),
    genreIds,
    runtime: row.runtime !== null && row.runtime !== undefined ? Number(row.runtime) : null,
    director: row.director,
    mainCast,
    isFixture: Boolean(row.is_fixture),
    needsReview: Boolean(row.needs_review),
    updatedAt: row.updated_at,
  };
}

export interface CatalogueMeta {
  version: string;
  targetYear: number;
  lastSyncedAt: string;
  syncMode: CatalogueMode;
}

export interface DatabaseAdapter extends QueryRunner {
  init(): Promise<void>;
  close(): Promise<void>;
  ping(): Promise<boolean>;
  withTransaction<T>(fn: (tx: QueryRunner) => Promise<T>): Promise<T>;
  getAllMovies(): Promise<Movie[]>;
  getMovieById(id: number): Promise<Movie | null>;
  upsertMovies(movies: Movie[], replaceAll?: boolean): Promise<void>;
  deleteMoviesExcept(keepIds: number[]): Promise<void>;
  getMeta(): Promise<CatalogueMeta | null>;
  setMeta(meta: CatalogueMeta): Promise<void>;
}

function convertPgParamsToSqlite(
  sql: string,
  params: unknown[] = []
): { sql: string; params: SQLInputValue[] } {
  const orderedParams: SQLInputValue[] = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_match, indexStr: string) => {
    const idx = Number(indexStr) - 1;
    const val = params[idx];
    if (val === undefined || val === null) {
      orderedParams.push(null);
    } else if (typeof val === 'boolean') {
      orderedParams.push(val ? 1 : 0);
    } else if (val instanceof Date) {
      orderedParams.push(val.toISOString());
    } else if (typeof val === 'object') {
      orderedParams.push(JSON.stringify(val));
    } else {
      orderedParams.push(val as SQLInputValue);
    }
    return '?';
  });
  return { sql: convertedSql, params: orderedParams };
}

class SqliteAdapter implements DatabaseAdapter {
  public readonly driver = 'sqlite' as const;
  private db: DatabaseSync | null = null;
  private readonly dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
  }

  private getDb(): DatabaseSync {
    if (!this.db) {
      throw new Error('SQLite database not initialized');
    }
    return this.db;
  }

  async init(): Promise<void> {
    if (this.db) return;
    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await runMigrations(this);
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  async ping(): Promise<boolean> {
    try {
      this.getDb().prepare('SELECT 1').get();
      return true;
    } catch {
      return false;
    }
  }

  async query<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const converted = convertPgParamsToSqlite(sql, params);
    const stmt = this.getDb().prepare(converted.sql);
    return stmt.all(...converted.params) as unknown as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
    const converted = convertPgParamsToSqlite(sql, params);
    const stmt = this.getDb().prepare(converted.sql);
    const result = stmt.run(...converted.params);
    return { rowCount: Number(result.changes ?? 0) };
  }

  async withTransaction<T>(fn: (tx: QueryRunner) => Promise<T>): Promise<T> {
    const db = this.getDb();
    db.exec('BEGIN');
    try {
      const result = await fn(this);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  async getAllMovies(): Promise<Movie[]> {
    const rows = this.getDb()
      .prepare('SELECT * FROM movies ORDER BY popularity DESC, id ASC')
      .all() as unknown as MovieRow[];
    return rows.map(rowToMovie);
  }

  async getMovieById(id: number): Promise<Movie | null> {
    const row = this.getDb()
      .prepare('SELECT * FROM movies WHERE id = ?')
      .get(id) as unknown as MovieRow | undefined;
    return row ? rowToMovie(row) : null;
  }

  async upsertMovies(movies: Movie[], replaceAll = false): Promise<void> {
    const db = this.getDb();
    db.exec('BEGIN');
    try {
      if (replaceAll) {
        db.exec('DELETE FROM movies');
      }
      const stmt = db.prepare(`
        INSERT INTO movies (
          id, title, original_title, original_language, release_date,
          poster_path, backdrop_path, overview, popularity, vote_average,
          vote_count, genre_ids, runtime, director, main_cast,
          is_fixture, needs_review, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          original_title = excluded.original_title,
          original_language = excluded.original_language,
          release_date = excluded.release_date,
          poster_path = excluded.poster_path,
          backdrop_path = excluded.backdrop_path,
          overview = excluded.overview,
          popularity = excluded.popularity,
          vote_average = excluded.vote_average,
          vote_count = excluded.vote_count,
          genre_ids = excluded.genre_ids,
          runtime = excluded.runtime,
          director = excluded.director,
          main_cast = excluded.main_cast,
          is_fixture = excluded.is_fixture,
          needs_review = excluded.needs_review,
          updated_at = excluded.updated_at
      `);

      for (const m of movies) {
        stmt.run(
          m.id,
          m.title,
          m.originalTitle,
          m.originalLanguage,
          m.releaseDate,
          m.posterPath,
          m.backdropPath,
          m.overview,
          m.popularity,
          m.voteAverage,
          m.voteCount,
          JSON.stringify(m.genreIds),
          m.runtime,
          m.director,
          JSON.stringify(m.mainCast),
          m.isFixture ? 1 : 0,
          m.needsReview ? 1 : 0,
          m.updatedAt
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  async deleteMoviesExcept(keepIds: number[]): Promise<void> {
    const db = this.getDb();
    if (keepIds.length === 0) {
      db.exec('DELETE FROM movies');
      return;
    }
    const placeholders = keepIds.map(() => '?').join(',');
    db.prepare(`DELETE FROM movies WHERE id NOT IN (${placeholders})`).run(...keepIds);
  }

  async getMeta(): Promise<CatalogueMeta | null> {
    const row = this.getDb()
      .prepare("SELECT value FROM catalogue_meta WHERE key = 'catalogue'")
      .get() as { value: string } | undefined;
    if (!row) return null;
    return JSON.parse(row.value) as CatalogueMeta;
  }

  async setMeta(meta: CatalogueMeta): Promise<void> {
    this.getDb()
      .prepare(
        `INSERT INTO catalogue_meta (key, value) VALUES ('catalogue', ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      )
      .run(JSON.stringify(meta));
  }
}

function buildPgPoolConfig(): PoolConfig {
  const base: PoolConfig = {
    max: env.DB_POOL_MAX,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  };

  if (env.DATABASE_URL) {
    return {
      ...base,
      connectionString: env.DATABASE_URL,
    };
  }

  const host =
    env.PGHOST ||
    (env.CLOUD_SQL_CONNECTION_NAME ? `/cloudsql/${env.CLOUD_SQL_CONNECTION_NAME}` : 'localhost');

  return {
    ...base,
    host,
    port: host.startsWith('/') ? undefined : env.PGPORT,
    user: env.PGUSER,
    password: env.PGPASSWORD,
    database: env.PGDATABASE,
  };
}

class PostgresAdapter implements DatabaseAdapter {
  public readonly driver = 'postgres' as const;
  private readonly pool: Pool;

  constructor() {
    this.pool = new Pool(buildPgPoolConfig());
  }

  async init(): Promise<void> {
    await this.pool.query('SELECT 1');
    if (env.NODE_ENV !== 'production') {
      await runMigrations(this);
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  async query<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query<T>(sql, params);
    return res.rows;
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
    const res = await this.pool.query(sql, params);
    return { rowCount: res.rowCount ?? 0 };
  }

  async withTransaction<T>(fn: (tx: QueryRunner) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const txRunner: QueryRunner = {
        driver: 'postgres',
        async query<R extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<R[]> {
          const res = await client.query<R>(sql, params);
          return res.rows;
        },
        async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
          const res = await client.query(sql, params);
          return { rowCount: res.rowCount ?? 0 };
        },
      };
      const result = await fn(txRunner);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getAllMovies(): Promise<Movie[]> {
    const res = await this.pool.query<MovieRow>('SELECT * FROM movies ORDER BY popularity DESC, id ASC');
    return res.rows.map(rowToMovie);
  }

  async getMovieById(id: number): Promise<Movie | null> {
    const res = await this.pool.query<MovieRow>('SELECT * FROM movies WHERE id = $1', [id]);
    return res.rows[0] ? rowToMovie(res.rows[0]) : null;
  }

  async upsertMovies(movies: Movie[], replaceAll = false): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      if (replaceAll) {
        await client.query('DELETE FROM movies');
      }
      for (const m of movies) {
        await client.query(
          `INSERT INTO movies (
            id, title, original_title, original_language, release_date,
            poster_path, backdrop_path, overview, popularity, vote_average,
            vote_count, genre_ids, runtime, director, main_cast,
            is_fixture, needs_review, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
          ON CONFLICT(id) DO UPDATE SET
            title = EXCLUDED.title,
            original_title = EXCLUDED.original_title,
            original_language = EXCLUDED.original_language,
            release_date = EXCLUDED.release_date,
            poster_path = EXCLUDED.poster_path,
            backdrop_path = EXCLUDED.backdrop_path,
            overview = EXCLUDED.overview,
            popularity = EXCLUDED.popularity,
            vote_average = EXCLUDED.vote_average,
            vote_count = EXCLUDED.vote_count,
            genre_ids = EXCLUDED.genre_ids,
            runtime = EXCLUDED.runtime,
            director = EXCLUDED.director,
            main_cast = EXCLUDED.main_cast,
            is_fixture = EXCLUDED.is_fixture,
            needs_review = EXCLUDED.needs_review,
            updated_at = EXCLUDED.updated_at`,
          [
            m.id,
            m.title,
            m.originalTitle,
            m.originalLanguage,
            m.releaseDate,
            m.posterPath,
            m.backdropPath,
            m.overview,
            m.popularity,
            m.voteAverage,
            m.voteCount,
            JSON.stringify(m.genreIds),
            m.runtime,
            m.director,
            JSON.stringify(m.mainCast),
            m.isFixture,
            m.needsReview,
            m.updatedAt,
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async deleteMoviesExcept(keepIds: number[]): Promise<void> {
    if (keepIds.length === 0) {
      await this.pool.query('DELETE FROM movies');
      return;
    }
    await this.pool.query('DELETE FROM movies WHERE NOT (id = ANY($1::int[]))', [keepIds]);
  }

  async getMeta(): Promise<CatalogueMeta | null> {
    const res = await this.pool.query<{ value: string }>(
      "SELECT value FROM catalogue_meta WHERE key = 'catalogue'"
    );
    return res.rows[0] ? (JSON.parse(res.rows[0].value) as CatalogueMeta) : null;
  }

  async setMeta(meta: CatalogueMeta): Promise<void> {
    await this.pool.query(
      `INSERT INTO catalogue_meta (key, value) VALUES ('catalogue', $1)
       ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify(meta)]
    );
  }
}

export function createDatabase(sqliteOverridePath?: string): DatabaseAdapter {
  if (env.hasPostgresConfig && !sqliteOverridePath) {
    return new PostgresAdapter();
  }
  return new SqliteAdapter(sqliteOverridePath ?? env.SQLITE_DB_PATH);
}

let sharedDb: DatabaseAdapter | null = null;

export async function getDatabase(): Promise<DatabaseAdapter> {
  if (!sharedDb) {
    sharedDb = createDatabase();
    await sharedDb.init();
  }
  return sharedDb;
}
