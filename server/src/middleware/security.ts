import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from '../config/env.js';

export function buildHelmetMiddleware() {
  return helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  });
}

export function buildCorsMiddleware() {
  const allowed = env.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  return cors({
    origin(origin, callback) {
      if (!origin || allowed.includes(origin) || env.NODE_ENV !== 'production') {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-admin-secret', 'x-csrf-token'],
  });
}

export const analyticsRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Analytics rate limit exceeded.',
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please pause briefly and try again.',
  },
});

export const tmdbLookupRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many TMDB lookup requests. Please wait a moment and try again.',
  },
});

export function requireAdminSecret(req: Request, res: Response, next: NextFunction): void {
  const provided = req.header('x-admin-secret');
  if (!env.ADMIN_SYNC_SECRET || provided !== env.ADMIN_SYNC_SECRET) {
    res.status(403).json({ error: 'Administrative synchronization is unauthorized.' });
    return;
  }
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof Error && err.message === 'Origin not allowed by CORS') {
    res.status(403).json({ error: 'Cross-origin request denied.' });
    return;
  }
  console.error('Unhandled server error:', err instanceof Error ? err.message : 'Unknown error');
  res.status(500).json({
    error: 'Something went wrong while loading cinema data. Please try again.',
  });
}
