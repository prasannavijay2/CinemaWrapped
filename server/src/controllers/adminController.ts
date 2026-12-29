import type { Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { DatabaseAdapter } from '../database/db.js';
import type { AdminRequest } from '../middleware/adminAuth.js';
import { createAdminAnalyticsService, resolveDateRange } from '../services/adminAnalyticsService.js';
import {
  ADMIN_SESSION_COOKIE,
  createAdminAuthService,
} from '../services/adminAuthService.js';

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10).max(200),
});

function parseRangeFromQuery(req: Request) {
  return resolveDateRange(
    typeof req.query.preset === 'string' ? req.query.preset : undefined,
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined
  );
}

export function createAdminController(db: DatabaseAdapter) {
  const authService = createAdminAuthService(db);
  const analyticsService = createAdminAnalyticsService(db);

  return {
    async login(req: Request, res: Response) {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid email and password are required.' });
        return;
      }

      const result = await authService.login(
        parsed.data.email,
        parsed.data.password,
        req.header('user-agent')
      );

      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      res.cookie(ADMIN_SESSION_COOKIE, result.rawToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 12 * 60 * 60 * 1000,
      });

      res.json({ admin: result.admin });
    },

    async logout(req: AdminRequest, res: Response) {
      const token = req.cookies?.[ADMIN_SESSION_COOKIE] as string | undefined;
      await authService.logout(token, req.admin?.id);
      res.clearCookie(ADMIN_SESSION_COOKIE, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
      res.json({ ok: true });
    },

    async me(req: AdminRequest, res: Response) {
      if (!req.admin) {
        res.status(401).json({ error: 'Not authenticated.' });
        return;
      }
      res.json({
        admin: {
          id: req.admin.id,
          email: req.admin.email,
          role: req.admin.role,
          lastLoginAt: req.admin.lastLoginAt,
          csrfToken: req.admin.csrfToken,
        },
      });
    },

    async changePassword(req: AdminRequest, res: Response) {
      if (!req.admin) {
        res.status(401).json({ error: 'Not authenticated.' });
        return;
      }
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'New password must be at least 10 characters.' });
        return;
      }
      const result = await authService.changePassword(
        req.admin.id,
        parsed.data.currentPassword,
        parsed.data.newPassword,
        req.admin.sessionIdHash
      );
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    },

    async revokeOtherSessions(req: AdminRequest, res: Response) {
      if (!req.admin) {
        res.status(401).json({ error: 'Not authenticated.' });
        return;
      }
      const revoked = await authService.revokeAllOtherSessions(
        req.admin.id,
        req.admin.sessionIdHash
      );
      res.json({ revoked });
    },

    async getAuditLogs(_req: AdminRequest, res: Response) {
      const logs = await authService.getAuditLogs(25);
      res.json({ logs });
    },

    async getDashboard(req: AdminRequest, res: Response) {
      const data = await analyticsService.getDashboard(parseRangeFromQuery(req));
      res.json(data);
    },

    async getTraffic(req: AdminRequest, res: Response) {
      const data = await analyticsService.getTrafficAnalytics(parseRangeFromQuery(req));
      res.json(data);
    },

    async getFunnel(req: AdminRequest, res: Response) {
      const data = await analyticsService.getEngagementAndFunnel(parseRangeFromQuery(req));
      res.json(data);
    },

    async getMovies(req: AdminRequest, res: Response) {
      const lang = typeof req.query.language === 'string' && req.query.language.trim() ? req.query.language.trim() : undefined;
      const data = await analyticsService.getMovieAnalytics(parseRangeFromQuery(req), lang);
      res.json(data);
    },

    async getReports(req: AdminRequest, res: Response) {
      const page = Math.max(1, Number(req.query.page ?? 1) || 1);
      const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20) || 20));
      const data = await analyticsService.getReportsAnalytics(parseRangeFromQuery(req), page, pageSize);
      res.json(data);
    },

    async getLanguages(req: AdminRequest, res: Response) {
      const data = await analyticsService.getMovieAnalytics(parseRangeFromQuery(req));
      res.json({ languages: data.languageDistribution });
    },

    async getPersonalities(req: AdminRequest, res: Response) {
      const data = await analyticsService.getMovieAnalytics(parseRangeFromQuery(req));
      res.json({ personalities: data.personalities });
    },

    async exportCsv(req: AdminRequest, res: Response) {
      const csv = await analyticsService.exportCsv(parseRangeFromQuery(req));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="dbc-wrapped-2026-reports.csv"');
      res.send(csv);
    },
  };
}
