import crypto from 'node:crypto';
import readline from 'node:readline';
import { env } from '../config/env.js';
import { createDatabase } from '../database/db.js';
import { runMigrations } from '../database/migrations.js';
import { hashPassword } from '../utils/password.js';

function promptPasswordHidden(promptText: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const mutableStdout = rl as unknown as { output: NodeJS.WritableStream; _writeToOutput?: (s: string) => void };
    process.stdout.write(promptText);
    mutableStdout._writeToOutput = () => {};
    rl.question('', (answer) => {
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  let password = env.ADMIN_BOOTSTRAP_PASSWORD;

  if (!password) {
    if (!process.stdin.isTTY) {
      throw new Error(
        'Provide ADMIN_BOOTSTRAP_PASSWORD via Secret Manager / env or run interactively in a TTY.'
      );
    }
    password = await promptPasswordHidden(`Enter initial admin password for ${email}: `);
  }

  if (password.length < 8) {
    throw new Error('Admin password must be at least 8 characters long.');
  }

  const db = createDatabase();
  try {
    await db.init();
    await runMigrations(db);

    const existing = await db.query<{ id: string }>(
      'SELECT id FROM admin_users WHERE email = $1',
      [email]
    );

    if (existing.length > 0) {
      console.log(`Admin account ${email} already exists — skipping bootstrap.`);
      return;
    }

    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await db.execute(
      `INSERT INTO admin_users (id, email, password_hash, role, is_active, failed_attempts, created_at, updated_at)
       VALUES ($1, $2, $3, 'admin', $4, 0, $5, $6)`,
      [id, email, passwordHash, true, now, now]
    );

    await db.execute(
      `INSERT INTO admin_audit_logs (id, admin_user_id, action, relevant_metadata, created_at)
       VALUES ($1, $2, 'admin.bootstrap', $3, $4)`,
      [crypto.randomUUID(), id, JSON.stringify({ email }), now]
    );

    console.log(`Initial administrator ${email} bootstrapped successfully [${db.driver}].`);
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error('Admin bootstrap failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
