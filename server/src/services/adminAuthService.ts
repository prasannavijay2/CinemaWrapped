import crypto from 'node:crypto';
import type { DatabaseAdapter } from '../database/db.js';
import {
  generateCsrfToken,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../utils/password.js';

export const ADMIN_SESSION_COOKIE = 'dbc_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

interface AdminUserRow extends Record<string, unknown> {
  id: string;
  email: string;
  password_hash: string;
  role: string;
  is_active: number | boolean;
  failed_attempts: number;
  locked_until: string | null;
  last_login_at: string | null;
}

interface SessionRow extends Record<string, unknown> {
  session_id: string;
  admin_user_id: string;
  email: string;
  role: string;
  is_active: number | boolean;
  last_login_at: string | null;
  expires_at: string;
  revoked_at: string | null;
}

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: string;
  lastLoginAt: string | null;
  sessionIdHash: string;
  csrfToken: string;
}

export function createAdminAuthService(db: DatabaseAdapter) {
  async function writeAuditLog(
    adminUserId: string | null,
    action: string,
    metadata: Record<string, unknown> = {}
  ) {
    await db.execute(
      `INSERT INTO admin_audit_logs (id, admin_user_id, action, relevant_metadata, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [crypto.randomUUID(), adminUserId, action, JSON.stringify(metadata), new Date().toISOString()]
    );
  }

  return {
    async login(emailInput: string, password: string, userAgent?: string) {
      const email = emailInput.trim().toLowerCase();
      const rows = await db.query<AdminUserRow>(
        'SELECT * FROM admin_users WHERE email = $1',
        [email]
      );
      const user = rows[0];

      if (!user || !user.is_active) {
        await writeAuditLog(null, 'admin.login_failed', { reason: 'unknown_or_inactive' });
        return { ok: false as const, status: 401, error: 'Invalid email or password.' };
      }

      if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
        await writeAuditLog(user.id, 'admin.login_throttled', {});
        return {
          ok: false as const,
          status: 429,
          error: 'Too many failed attempts. Please wait 15 minutes before retrying.',
        };
      }

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        const nextFailed = Number(user.failed_attempts ?? 0) + 1;
        const lockedUntil =
          nextFailed >= MAX_FAILED_ATTEMPTS
            ? new Date(Date.now() + LOCKOUT_MS).toISOString()
            : null;
        await db.execute(
          `UPDATE admin_users SET failed_attempts = $1, locked_until = $2, updated_at = $3 WHERE id = $4`,
          [nextFailed, lockedUntil, new Date().toISOString(), user.id]
        );
        await writeAuditLog(user.id, 'admin.login_failed', { failedAttempts: nextFailed });
        return {
          ok: false as const,
          status: lockedUntil ? 429 : 401,
          error: lockedUntil
            ? 'Account temporarily locked after repeated failed attempts.'
            : 'Invalid email or password.',
        };
      }

      const rawToken = generateSessionToken();
      const tokenHash = hashSessionToken(rawToken);
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

      await db.execute(
        `UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, last_login_at = $1, updated_at = $2 WHERE id = $3`,
        [now, now, user.id]
      );

      await db.execute(
        `INSERT INTO admin_sessions (id, admin_user_id, expires_at, user_agent, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [tokenHash, user.id, expiresAt, (userAgent ?? '').slice(0, 200), now]
      );

      await writeAuditLog(user.id, 'admin.login_success', {});

      return {
        ok: true as const,
        rawToken,
        expiresAt,
        admin: {
          id: user.id,
          email: user.email,
          role: user.role,
          lastLoginAt: now,
          csrfToken: generateCsrfToken(tokenHash),
        },
      };
    },

    async verifySession(rawToken: string | undefined): Promise<AuthenticatedAdmin | null> {
      if (!rawToken) return null;
      const tokenHash = hashSessionToken(rawToken);
      const rows = await db.query<SessionRow>(
        `SELECT s.id AS session_id, s.admin_user_id, s.expires_at, s.revoked_at,
                u.email, u.role, u.is_active, u.last_login_at
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.admin_user_id
         WHERE s.id = $1`,
        [tokenHash]
      );
      const row = rows[0];
      if (!row || row.revoked_at || !row.is_active) return null;
      if (new Date(row.expires_at).getTime() <= Date.now()) return null;

      return {
        id: row.admin_user_id,
        email: row.email,
        role: row.role,
        lastLoginAt: row.last_login_at,
        sessionIdHash: row.session_id,
        csrfToken: generateCsrfToken(row.session_id),
      };
    },

    async logout(rawToken: string | undefined, adminUserId?: string): Promise<void> {
      if (!rawToken) return;
      const tokenHash = hashSessionToken(rawToken);
      await db.execute(
        'UPDATE admin_sessions SET revoked_at = $1 WHERE id = $2',
        [new Date().toISOString(), tokenHash]
      );
      if (adminUserId) {
        await writeAuditLog(adminUserId, 'admin.logout', {});
      }
    },

    async revokeAllOtherSessions(adminUserId: string, keepSessionHash: string): Promise<number> {
      const res = await db.execute(
        `UPDATE admin_sessions SET revoked_at = $1
         WHERE admin_user_id = $2 AND id != $3 AND revoked_at IS NULL`,
        [new Date().toISOString(), adminUserId, keepSessionHash]
      );
      await writeAuditLog(adminUserId, 'admin.sessions_revoked', { count: res.rowCount });
      return res.rowCount;
    },

    async changePassword(
      adminUserId: string,
      currentPassword: string,
      newPassword: string,
      keepSessionHash: string
    ) {
      const rows = await db.query<AdminUserRow>(
        'SELECT * FROM admin_users WHERE id = $1',
        [adminUserId]
      );
      const user = rows[0];
      if (!user) {
        return { ok: false as const, status: 404, error: 'Administrator account not found.' };
      }

      const matches = await verifyPassword(currentPassword, user.password_hash);
      if (!matches) {
        await writeAuditLog(adminUserId, 'admin.password_change_failed', {});
        return { ok: false as const, status: 400, error: 'Current password is incorrect.' };
      }

      const nextHash = await hashPassword(newPassword);
      const now = new Date().toISOString();
      await db.execute(
        'UPDATE admin_users SET password_hash = $1, updated_at = $2 WHERE id = $3',
        [nextHash, now, adminUserId]
      );
      await db.execute(
        `UPDATE admin_sessions SET revoked_at = $1
         WHERE admin_user_id = $2 AND id != $3 AND revoked_at IS NULL`,
        [now, adminUserId, keepSessionHash]
      );
      await writeAuditLog(adminUserId, 'admin.password_changed', {});
      return { ok: true as const };
    },

    async getAuditLogs(limit = 20) {
      return db.query<{
        id: string;
        action: string;
        relevant_metadata: unknown;
        created_at: string;
      }>(
        'SELECT id, action, relevant_metadata, created_at FROM admin_audit_logs ORDER BY created_at DESC LIMIT $1',
        [limit]
      );
    },
  };
}
