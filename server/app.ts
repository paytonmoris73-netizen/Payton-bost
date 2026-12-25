import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getDb } from './db/schema.js';
import { devAuthMiddleware } from './middleware/auth.js';
import websitesRouter from './routes/websites.js';
import issuesRouter from './routes/issues.js';
import alertsRouter from './routes/alerts.js';
import dashboardRouter from './routes/dashboard.js';
import scannerRouter from './routes/scanner.js';
import aiRouter from './routes/ai.js';
import automationRouter from './routes/automation.js';

/**
 * Builds the Express app without starting the HTTP server or the monitoring
 * scheduler, so tests can run it in-process against a temporary database.
 */
export function createApp(): express.Express {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    try {
      getDb().prepare('SELECT 1').get();
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'error', error: 'Database unavailable' });
    }
  });

  app.use('/api/scanner', scannerRouter);

  app.use('/api', devAuthMiddleware);
  app.use('/api/websites', websitesRouter);
  app.use('/api/issues', issuesRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/automation', automationRouter);

  // Unknown API routes return JSON, not Express's HTML page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Request body is not valid JSON' });
      return;
    }
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request body is too large' });
      return;
    }
    console.error('[server] Error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
