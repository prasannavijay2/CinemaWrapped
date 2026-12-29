import { env } from '../config/env.js';
import { getDatabase } from '../database/db.js';
import { seedFixtureCatalogue, syncFromTmdb } from '../services/syncService.js';

async function main() {
  const args = new Set(process.argv.slice(2));
  const forceFixture = args.has('--fixture');
  const incremental = args.has('--incremental');

  const db = await getDatabase();
  try {
    if (forceFixture || !env.hasTmdbApiKey) {
      if (!forceFixture && !env.hasTmdbApiKey) {
        console.warn('TMDB_API_KEY is not configured. Running in clearly-labelled development fixture mode.');
      }
      const summary = await seedFixtureCatalogue(db);
      console.log('Fixture catalogue sync complete:', JSON.stringify(summary, null, 2));
      return;
    }

    console.log(`Starting TMDB ${env.CATALOGUE_TARGET_YEAR} movie sync (incremental=${incremental})...`);
    const summary = await syncFromTmdb(db, { incremental });
    console.log('TMDB catalogue sync complete:', JSON.stringify(summary, null, 2));
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error('Movie sync failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
