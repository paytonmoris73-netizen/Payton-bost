import { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { createDefaultRules } from '../services/automationEngine.js';

const router = Router();
const defaultRulesInitialized = new Set<string>();

// GET /api/automation/rules — list rules
router.get('/rules', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();

  if (!defaultRulesInitialized.has(workspaceId)) {
    createDefaultRules(workspaceId);
    defaultRulesInitialized.add(workspaceId);
  }

  const rules = db.prepare(
    `SELECT * FROM automation_rules WHERE workspace_id = ? ORDER BY created_at DESC`
  ).all(workspaceId);

  res.json({
    rules: rules.map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      enabled: !!r.enabled,
      triggerType: r.trigger_type,
      triggerConfig: JSON.parse(r.trigger_config || '{}'),
      conditions: JSON.parse(r.conditions || '[]'),
      actions: JSON.parse(r.actions || '[]'),
      cooldownMinutes: r.cooldown_minutes,
      lastTriggeredAt: r.last_triggered_at,
      triggerCount: r.trigger_count,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    })),
  });
});

// POST /api/automation/rules — create rule
router.post('/rules', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const { name, description, triggerType, triggerConfig, conditions, actions, cooldownMinutes } = req.body;

  if (!name || !triggerType) {
    res.status(400).json({ error: 'Name and trigger type are required' });
    return;
  }

  const validTriggers = ['issue_detected', 'anomaly_detected', 'prediction_created', 'threshold_crossed', 'schedule', 'recovery_detected'];
  if (!validTriggers.includes(triggerType)) {
    res.status(400).json({ error: 'Invalid trigger type' });
    return;
  }

  const id = uuid();
  db.prepare(
    `INSERT INTO automation_rules (id, workspace_id, name, description, trigger_type, trigger_config, conditions, actions, cooldown_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, workspaceId, name, description || null, triggerType,
    JSON.stringify(triggerConfig || {}),
    JSON.stringify(conditions || []),
    JSON.stringify(actions || []),
    cooldownMinutes || 60);

  const rule = db.prepare('SELECT * FROM automation_rules WHERE id = ?').get(id) as any;

  res.status(201).json({
    rule: {
      id: rule.id,
      name: rule.name,
      description: rule.description,
      enabled: !!rule.enabled,
      triggerType: rule.trigger_type,
      triggerConfig: JSON.parse(rule.trigger_config),
      conditions: JSON.parse(rule.conditions),
      actions: JSON.parse(rule.actions),
      cooldownMinutes: rule.cooldown_minutes,
      triggerCount: rule.trigger_count,
      createdAt: rule.created_at,
    },
  });
});

// PUT /api/automation/rules/:id — update rule
router.put('/rules/:id', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const { name, description, enabled, triggerType, triggerConfig, conditions, actions, cooldownMinutes } = req.body;

  const existing = db.prepare('SELECT * FROM automation_rules WHERE id = ? AND workspace_id = ?').get(req.params.id, workspaceId) as any;
  if (!existing) {
    res.status(404).json({ error: 'Rule not found' });
    return;
  }

  db.prepare(
    `UPDATE automation_rules SET name = ?, description = ?, enabled = ?, trigger_type = ?, trigger_config = ?, conditions = ?, actions = ?, cooldown_minutes = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    name ?? existing.name,
    description !== undefined ? description : existing.description,
    enabled !== undefined ? (enabled ? 1 : 0) : existing.enabled,
    triggerType ?? existing.trigger_type,
    triggerConfig ? JSON.stringify(triggerConfig) : existing.trigger_config,
    conditions ? JSON.stringify(conditions) : existing.conditions,
    actions ? JSON.stringify(actions) : existing.actions,
    cooldownMinutes ?? existing.cooldown_minutes,
    req.params.id,
  );

  res.json({ updated: true });
});

// DELETE /api/automation/rules/:id
router.delete('/rules/:id', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const result = db.prepare('DELETE FROM automation_rules WHERE id = ? AND workspace_id = ?').run(req.params.id, workspaceId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Rule not found' });
    return;
  }
  res.json({ deleted: true });
});

// PATCH /api/automation/rules/:id/toggle — enable/disable
router.patch('/rules/:id/toggle', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const existing = db.prepare('SELECT enabled FROM automation_rules WHERE id = ? AND workspace_id = ?').get(req.params.id, workspaceId) as any;
  if (!existing) {
    res.status(404).json({ error: 'Rule not found' });
    return;
  }

  db.prepare(`UPDATE automation_rules SET enabled = ?, updated_at = datetime('now') WHERE id = ? AND workspace_id = ?`)
    .run(existing.enabled ? 0 : 1, req.params.id, workspaceId);

  res.json({ enabled: !existing.enabled });
});

// GET /api/automation/executions — execution history
router.get('/executions', (req: Request, res: Response) => {
  const workspaceId = (req as any).workspaceId;
  const db = getDb();
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);

  const executions = db.prepare(
    `SELECT ae.*, ar.name as rule_name FROM automation_executions ae JOIN automation_rules ar ON ar.id = ae.rule_id WHERE ae.workspace_id = ? ORDER BY ae.created_at DESC LIMIT ?`
  ).all(workspaceId, limit);

  res.json({
    executions: executions.map((e: any) => ({
      id: e.id,
      ruleId: e.rule_id,
      ruleName: e.rule_name,
      websiteId: e.website_id,
      triggerEvent: e.trigger_event,
      actionsTaken: JSON.parse(e.actions_taken || '[]'),
      status: e.status,
      errorMessage: e.error_message,
      executionTimeMs: e.execution_time_ms,
      createdAt: e.created_at,
    })),
  });
});

export default router;
