import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const serverEnvPath = path.resolve(__dirname, '../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config({ path: serverEnvPath, override: false });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().trim().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TMDB_API_KEY: z.string().trim().optional().default(''),
  ADMIN_SYNC_SECRET: z.string().trim().optional().default(''),
  SESSION_SECRET: z.string().trim().optional().default(''),
  ADMIN_EMAIL: z.string().trim().email().default('prasannavijay32@gmail.com'),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().optional().default(''),
  SQLITE_DB_PATH: z.string().trim().default('./data/cinema-wrapped.db'),
  DATABASE_URL: z.string().trim().optional().default(''),
  CLOUD_SQL_CONNECTION_NAME: z.string().trim().optional().default(''),
  PGHOST: z.string().trim().optional().default(''),
  PGPORT: z.coerce.number().int().positive().default(5432),
  PGUSER: z.string().trim().optional().default(''),
  PGPASSWORD: z.string().optional().default(''),
  PGDATABASE: z.string().trim().optional().default(''),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  CATALOGUE_TARGET_YEAR: z.coerce.number().int().min(2020).max(2030).default(2026),
  SYNC_LIMIT_ML: z.coerce.number().int().positive().default(50),
  SYNC_LIMIT_TE: z.coerce.number().int().positive().default(50),
  SYNC_LIMIT_HI: z.coerce.number().int().positive().default(50),
  SYNC_LIMIT_EN: z.coerce.number().int().positive().default(80),
  SYNC_LIMIT_KN: z.coerce.number().int().positive().default(30),
  SYNC_LIMIT_KO: z.coerce.number().int().positive().default(20),
  SYNC_LIMIT_JA: z.coerce.number().int().positive().default(15),
  SYNC_LIMIT_FR: z.coerce.number().int().positive().default(10),
  SYNC_LIMIT_ES: z.coerce.number().int().positive().default(10),
  SYNC_LIMIT_OTHER: z.coerce.number().int().positive().default(40),
  CLIENT_ORIGIN: z.string().trim().default('http://localhost:5173'),
  PUBLIC_APP_URL: z.string().trim().default('http://localhost:5173'),
  ANALYTICS_RETENTION_DAYS: z.coerce.number().int().min(30).max(3650).default(365),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid server environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Server configuration validation failed.');
}

const raw = parsed.data;
const resolvedSqlitePath = path.isAbsolute(raw.SQLITE_DB_PATH)
  ? raw.SQLITE_DB_PATH
  : path.resolve(__dirname, '../../', raw.SQLITE_DB_PATH);

const effectiveSessionSecret =
  raw.SESSION_SECRET.length >= 16
    ? raw.SESSION_SECRET
    : raw.NODE_ENV === 'production'
      ? (() => {
          throw new Error('SESSION_SECRET (min 16 chars) is required in production.');
        })()
      : crypto.randomBytes(32).toString('hex');

const hasPostgresConfig =
  raw.DATABASE_URL.length > 0 || (raw.PGDATABASE.length > 0 && raw.PGUSER.length > 0);

export const env = {
  ...raw,
  SQLITE_DB_PATH: resolvedSqlitePath,
  SESSION_SECRET: effectiveSessionSecret,
  hasPostgresConfig,
  hasTmdbApiKey: raw.TMDB_API_KEY.length > 0 && raw.TMDB_API_KEY !== 'YOUR_API_KEY',
  languageLimits: {
    ta: null, // All available
    ml: raw.SYNC_LIMIT_ML,
    te: raw.SYNC_LIMIT_TE,
    hi: raw.SYNC_LIMIT_HI,
    en: raw.SYNC_LIMIT_EN,
    kn: raw.SYNC_LIMIT_KN,
    ko: raw.SYNC_LIMIT_KO,
    ja: raw.SYNC_LIMIT_JA,
    fr: raw.SYNC_LIMIT_FR,
    es: raw.SYNC_LIMIT_ES,
    other: raw.SYNC_LIMIT_OTHER,
  } as Record<string, number | null>,
};
