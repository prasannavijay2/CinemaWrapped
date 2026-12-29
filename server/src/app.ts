import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import type { DatabaseAdapter } from './database/db.js';
import {
  apiRateLimiter,
  buildCorsMiddleware,
  buildHelmetMiddleware,
  errorHandler,
} from './middleware/security.js';
import { createApiRouter } from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(db: DatabaseAdapter) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(cookieParser());
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', apiRateLimiter, createApiRouter(db));

  // Serve production client build if present
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(
      express.static(clientDist, {
        maxAge: '1y',
        immutable: true,
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
