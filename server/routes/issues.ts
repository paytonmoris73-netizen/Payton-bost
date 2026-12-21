import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema.js';

const router = Router();
const p = (v: string | string[] | undefined): string => Array.isArray(v) ? v[0] : v || '';

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const { status, severity } = req.query;

  let sql = `SELECT i.*, w.name as website_name, w.url as website_url
    FROM issues i JOIN websites w ON w.id = i.website_id
    WHERE w.workspace_id = ?`;
  const params: any[] = [req.workspaceId];

  if (status && ['open', 'investigating', 'resolved'].includes(status as string)) {
    sql += ' AND i.status = ?';
    params.push(status);
  }
  if (severity && ['critical', 'warning', 'info'].includes(severity as string)) {
    sql += ' AND i.severity = ?';
    params.push(severity);
  }

  sql += ' ORDER BY CASE i.severity WHEN \'critical\' THEN 0 WHEN \'warning\' THEN 1 ELSE 2 END, i.last_detected_at DESC';

  const issues = db.prepare(sql).all(...params);
  res.json({ issues });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const issue = db.prepare(
    `SELECT i.*, w.name as website_name, w.url as website_url
     FROM issues i JOIN websites w ON w.id = i.website_id
     WHERE i.id = ? AND w.workspace_id = ?`
  ).get(p(req.params.id), req.workspaceId);

  if (!issue) return res.status(404).json({ error: 'Issue not found' });
  res.json({ issue });
});

router.patch('/:id/status', (req: Request, res: Response) => {
  const db = getDb();
  const { status } = req.body;
  if (!status || !['open', 'investigating', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Use: open, investigating, resolved' });
  }

  const existing = db.prepare(
    `SELECT i.id FROM issues i JOIN websites w ON w.id = i.website_id WHERE i.id = ? AND w.workspace_id = ?`
  ).get(p(req.params.id), req.workspaceId);
  if (!existing) return res.status(404).json({ error: 'Issue not found' });

  if (status === 'resolved') {
    db.prepare(`UPDATE issues SET status = ?, resolved_at = datetime('now') WHERE id = ?`).run(status, p(req.params.id));
  } else {
    db.prepare(`UPDATE issues SET status = ? WHERE id = ?`).run(status, p(req.params.id));
  }

  const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(p(req.params.id));
  res.json({ issue });
});

export default router;
