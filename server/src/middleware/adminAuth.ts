import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import type { DatabaseAdapter } from '../database/db.js';
import {
  ADMIN_SESSION_COOKIE,
  createAdminAuthService,
  type AuthenticatedAdmin,
} from '../services/adminAuthService.js';
import { verifyCsrfToken } from '../utils/password.js';

export interface AdminRequest extends Request {
  admin?: AuthenticatedAdmin;
}

export const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many login attempts. Please wait 15 minutes and try again.',
  },
});

export function createRequireAdminMiddleware(db: DatabaseAdapter) {
  const authService = createAdminAuthService(db);

  return async function requireAdmin(
    req: AdminRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const token = req.cookies?.[ADMIN_SESSION_COOKIE] as string | undefined;
      const admin = await authService.verifySession(token);
      if (!admin || admin.role !== 'admin') {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
        const csrfHeader = req.header('x-csrf-token') ?? '';
        if (!csrfHeader || !verifyCsrfToken(admin.sessionIdHash, csrfHeader)) {
          res.status(403).json({ error: 'Invalid or missing CSRF token.' });
          return;
        }
      }

      req.admin = admin;
      next();
    } catch {
      res.status(401).json({ error: 'Session verification failed.' });
    }
  };
}
