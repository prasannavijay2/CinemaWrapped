import type { NextFunction, Request, Response } from 'express';
import type { DatabaseAdapter } from '../database/db.js';
import {
  createAnalyticsIngestionService,
  eventsBatchSchema,
  journeySchema,
  reportSubmissionSchema,
  sessionSchema,
} from '../services/analyticsIngestionService.js';

export function createAnalyticsController(db: DatabaseAdapter) {
  const service = createAnalyticsIngestionService(db);

  return {
    async recordSession(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = sessionSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid session payload.' });
          return;
        }
        await service.upsertSession(parsed.data);
        res.status(204).end();
      } catch (err) {
        next(err);
      }
    },

    async recordJourney(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = journeySchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid journey payload.' });
          return;
        }
        await service.upsertJourney(parsed.data);
        res.status(204).end();
      } catch (err) {
        next(err);
      }
    },

    async recordEvents(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = eventsBatchSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid analytics event payload.' });
          return;
        }
        const events = 'events' in parsed.data ? parsed.data.events : [parsed.data];
        const result = await service.recordEvents(events);
        res.status(202).json(result);
      } catch (err) {
        next(err);
      }
    },

    async recordReport(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = reportSubmissionSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid report payload.' });
          return;
        }
        const result = await service.saveReport(parsed.data);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
