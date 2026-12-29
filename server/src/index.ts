import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDatabase } from './database/db.js';
import { seedFixtureCatalogue, syncFromTmdb } from './services/syncService.js';

async function bootstrap() {
  const db = await getDatabase();

  if (env.NODE_ENV !== 'production') {
    const existing = await db.getAllMovies();
    if (existing.length === 0) {
      if (env.hasTmdbApiKey) {
        console.log('No local movies found. Synchronizing 2026 catalogue from TMDB...');
        const summary = await syncFromTmdb(db);
        console.log(`Synced ${summary.totalStored} movies from TMDB (${summary.version}).`);
      } else {
        console.log('No TMDB_API_KEY configured. Seeding development fixture 2026 catalogue...');
        const summary = await seedFixtureCatalogue(db);
        console.log(`Seeded ${summary.totalStored} fixture movies (${summary.version}).`);
      }
    }
  }

  const app = createApp(db);
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(
      JSON.stringify({
        event: 'server_started',
        host: env.HOST,
        port: env.PORT,
        driver: db.driver,
        env: env.NODE_ENV,
      })
    );
  });

  const shutdown = async (signal: string) => {
    console.log(JSON.stringify({ event: 'server_shutdown', signal }));
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
