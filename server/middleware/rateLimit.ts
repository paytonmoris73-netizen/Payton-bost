import { Request, Response, NextFunction } from 'express';
import { getDb } from '../db/schema.js';
import { toSqlTime } from '../lib/time.js';

const SCAN_LIMIT = 5;
const SCAN_WINDOW_MINUTES = 60;

export function scanRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const db = getDb();

  const windowStart = toSqlTime(new Date(Date.now() - SCAN_WINDOW_MINUTES * 60 * 1000));

  db.prepare(`DELETE FROM scan_rate_limits WHERE window_start < ?`).run(windowStart);

  const record = db.prepare('SELECT * FROM scan_rate_limits WHERE ip_address = ?').get(ip) as any;

  if (record) {
    if (record.scan_count >= SCAN_LIMIT) {
      res.status(429).json({
        error: 'Rate limit exceeded',
        message: `Maximum ${SCAN_LIMIT} scans per hour. Please try again later.`,
        retryAfter: SCAN_WINDOW_MINUTES * 60,
      });
      return;
    }
    db.prepare('UPDATE scan_rate_limits SET scan_count = scan_count + 1 WHERE ip_address = ?').run(ip);
  } else {
    db.prepare('INSERT INTO scan_rate_limits (ip_address) VALUES (?)').run(ip);
  }

  next();
}
