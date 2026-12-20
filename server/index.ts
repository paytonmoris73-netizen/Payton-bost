import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getDb, closeDb } from './db/schema.js';
import { devAuthMiddleware } from './middleware/auth.js';
import { startScheduler, stopScheduler } from './services/scheduler.js';
import websitesRouter from './routes/websites.js';
import issuesRouter from './routes/issues.js';
import alertsRouter from './routes/alerts.js';
import dashboardRouter from './routes/dashboard.js';
import scannerRouter from './routes/scanner.js';
import aiRouter from './routes/ai.js';
import automationRouter from './routes/automation.js';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  try {
    getDb().prepare('SELECT 1').get();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  } catch (err: any) {
    res.status(503).json({ status: 'error', error: err.message });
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

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[server] Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] LeadGuard API running on port ${PORT}`);
  getDb();
  console.log('[server] Database initialized');
  startScheduler();
});

function shutdown() {
  console.log('[server] Shutting down...');
  stopScheduler();
  server.close(() => {
    closeDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
