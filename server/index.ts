import { getDb, closeDb } from './db/schema.js';
import { startScheduler, stopScheduler } from './services/scheduler.js';
import { createApp } from './app.js';

const app = createApp();
const PORT = parseInt(process.env.PORT || '3001', 10);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] LeadGuard API running on port ${PORT}`);
  getDb();
  console.log('[server] Database initialized');
  startScheduler();
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[server] Port ${PORT} is already in use. Stop the other LeadGuard server or set PORT to a free port.`);
  } else {
    console.error('[server] Failed to start:', err);
  }
  process.exit(1);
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
