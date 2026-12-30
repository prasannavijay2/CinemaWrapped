import { Router } from 'express';
import type { DatabaseAdapter } from '../database/db.js';
import { createAdminController } from '../controllers/adminController.js';
import { createAnalyticsController } from '../controllers/analyticsController.js';
import { createCatalogueController } from '../controllers/catalogueController.js';
import { adminLoginRateLimiter, createRequireAdminMiddleware } from '../middleware/adminAuth.js';
import {
  analyticsRateLimiter,
  requireAdminSecret,
  tmdbLookupRateLimiter,
} from '../middleware/security.js';

export function createApiRouter(db: DatabaseAdapter): Router {
  const router = Router();
  const catalogueController = createCatalogueController(db);
  const analyticsController = createAnalyticsController(db);
  const adminController = createAdminController(db);
  const requireAdmin = createRequireAdminMiddleware(db);

  // Health & Readiness
  router.get('/health', catalogueController.health);
  router.get('/ready', async (_req, res) => {
    const dbOk = await db.ping();
    if (!dbOk) {
      res.status(503).json({ status: 'not_ready', db: 'disconnected' });
      return;
    }
    res.json({ status: 'ready', db: db.driver });
  });

  // Public Movie Catalogue
  router.get('/movies/languages', catalogueController.getLanguages);
  router.get('/movies/search', catalogueController.searchMovies);
  router.get('/movies/search-tmdb', tmdbLookupRateLimiter, catalogueController.searchTmdb);
  router.post('/movies/add-from-tmdb', tmdbLookupRateLimiter, catalogueController.addMovieFromTmdb);
  router.get('/movies/poster-proxy', catalogueController.proxyPoster);
  router.get('/movies', catalogueController.getMovies);
  router.get('/movies/:id', catalogueController.getMovieById);
  router.get('/catalogue/stats', catalogueController.getStats);
  router.get('/catalogue/version', catalogueController.getVersion);
  router.post('/admin/sync', requireAdminSecret, catalogueController.adminSync);

  // Public TV / Web Series Lookup (additive, read-only)
  router.get('/series/search-tmdb', tmdbLookupRateLimiter, catalogueController.searchSeriesTmdb);
  router.get('/series/tmdb/:id', tmdbLookupRateLimiter, catalogueController.getSeriesTmdbDetails);

  // Public First-Party Anonymous Analytics
  router.post('/analytics/session', analyticsRateLimiter, analyticsController.recordSession);
  router.post('/analytics/journey', analyticsRateLimiter, analyticsController.recordJourney);
  router.post('/analytics/events', analyticsRateLimiter, analyticsController.recordEvents);
  router.post('/analytics/report', analyticsRateLimiter, analyticsController.recordReport);

  // Admin Authentication
  router.post('/admin/auth/login', adminLoginRateLimiter, adminController.login);
  router.post('/admin/auth/logout', requireAdmin, adminController.logout);
  router.get('/admin/auth/me', requireAdmin, adminController.me);
  router.post('/admin/auth/change-password', requireAdmin, adminController.changePassword);
  router.post('/admin/auth/revoke-sessions', requireAdmin, adminController.revokeOtherSessions);

  // Admin Analytics & Management APIs (all protected)
  router.get('/admin/dashboard', requireAdmin, adminController.getDashboard);
  router.get('/admin/analytics/traffic', requireAdmin, adminController.getTraffic);
  router.get('/admin/analytics/funnel', requireAdmin, adminController.getFunnel);
  router.get('/admin/analytics/movies', requireAdmin, adminController.getMovies);
  router.get('/admin/analytics/reports', requireAdmin, adminController.getReports);
  router.get('/admin/analytics/languages', requireAdmin, adminController.getLanguages);
  router.get('/admin/analytics/personalities', requireAdmin, adminController.getPersonalities);
  router.get('/admin/reports', requireAdmin, adminController.getReports);
  router.get('/admin/export', requireAdmin, adminController.exportCsv);
  router.get('/admin/audit-logs', requireAdmin, adminController.getAuditLogs);

  return router;
}
