import { Request, Response, NextFunction } from 'express';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';

const DEV_WORKSPACE_ID = 'ws_dev_default';
const DEV_WORKSPACE_NAME = 'My Business';

declare global {
  namespace Express {
    interface Request {
      workspaceId: string;
    }
  }
}

export function devAuthMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Dev auth adapter cannot be used in production. Configure real authentication.');
  }

  ensureDevWorkspace();
  req.workspaceId = DEV_WORKSPACE_ID;
  next();
}

let devWorkspaceCreated = false;

function ensureDevWorkspace(): void {
  if (devWorkspaceCreated) return;
  const db = getDb();
  const existing = db.prepare('SELECT id FROM workspaces WHERE id = ?').get(DEV_WORKSPACE_ID);
  if (!existing) {
    db.prepare('INSERT INTO workspaces (id, name) VALUES (?, ?)').run(DEV_WORKSPACE_ID, DEV_WORKSPACE_NAME);
  }
  devWorkspaceCreated = true;
}
