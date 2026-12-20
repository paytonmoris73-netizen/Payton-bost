import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema.js';

const router = Router();
const p = (v: string | string[] | undefined): string => Array.isArray(v) ? v[0] : v || '';

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const { type, unreadOnly } = req.query;

  let sql = `SELECT ae.*, w.name as website_name FROM alert_events ae
    JOIN websites w ON w.id = ae.website_id
    WHERE ae.workspace_id = ?`;
  const params: any[] = [req.workspaceId];

  if (type && ['critical', 'warning', 'info', 'resolved'].includes(type as string)) {
    sql += ' AND ae.alert_type = ?';
    params.push(type);
  }
  if (unreadOnly === 'true') {
    sql += ' AND ae.read = 0';
  }

  sql += ' ORDER BY ae.created_at DESC LIMIT 100';

  const alerts = db.prepare(sql).all(...params);
  const unreadCount = (db.prepare('SELECT COUNT(*) as c FROM alert_events WHERE workspace_id = ? AND read = 0').get(req.workspaceId) as any).c;

  res.json({ alerts, unreadCount });
});

router.patch('/:id/read', (req: Request, res: Response) => {
  const db = getDb();
  const r = db.prepare('UPDATE alert_events SET read = 1 WHERE id = ? AND workspace_id = ?')
    .run(p(req.params.id), req.workspaceId);
  if (r.changes === 0) return res.status(404).json({ error: 'Alert not found' });
  res.json({ read: true });
});

router.post('/mark-all-read', (req: Request, res: Response) => {
  const db = getDb();
  const r = db.prepare('UPDATE alert_events SET read = 1 WHERE workspace_id = ? AND read = 0')
    .run(req.workspaceId);
  res.json({ updated: r.changes });
});

export default router;
