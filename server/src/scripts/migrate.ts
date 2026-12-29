import { createDatabase } from '../database/db.js';
import { runMigrations } from '../database/migrations.js';

async function main() {
  const db = createDatabase();
  try {
    await db.init();
    const applied = await runMigrations(db);
    if (applied.length === 0) {
      console.log(`[${db.driver}] Database schema is already up to date.`);
    } else {
      console.log(`[${db.driver}] Applied migrations: ${applied.join(', ')}`);
    }
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
