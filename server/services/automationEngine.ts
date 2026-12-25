import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { createAlert } from './alertManager.js';
import { parseDbTime } from '../lib/time.js';

export interface AutomationRule {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  enabled: boolean;
  triggerType: string;
  triggerConfig: Record<string, any>;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  cooldownMinutes: number;
}

export interface AutomationCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
  value: any;
}

export interface AutomationAction {
  type: 'create_alert' | 'escalate_severity' | 'pause_monitoring' | 'resume_monitoring' | 'log_event' | 'mark_investigating' | 'run_check';
  config: Record<string, any>;
}

export async function evaluateAutomationRules(
  workspaceId: string,
  triggerType: string,
  eventData: Record<string, any>,
): Promise<void> {
  const db = getDb();

  const rules = db.prepare(
    `SELECT * FROM automation_rules WHERE workspace_id = ? AND trigger_type = ? AND enabled = 1`
  ).all(workspaceId, triggerType) as any[];

  for (const rule of rules) {
    try {
      if (rule.last_triggered_at) {
        const cooldownMs = (rule.cooldown_minutes || 60) * 60 * 1000;
        const lastTriggered = parseDbTime(rule.last_triggered_at);
        if (Date.now() - lastTriggered < cooldownMs) continue;
      }

      const conditions: AutomationCondition[] = JSON.parse(rule.conditions || '[]');
      if (!evaluateConditions(conditions, eventData)) continue;

      const actions: AutomationAction[] = JSON.parse(rule.actions || '[]');
      const executionId = uuid();
      const start = performance.now();
      const actionResults: string[] = [];
      let status: 'success' | 'partial' | 'failed' = 'success';
      let errorMessage: string | null = null;

      for (const action of actions) {
        try {
          await executeAction(action, workspaceId, eventData);
          actionResults.push(`${action.type}: success`);
        } catch (err: any) {
          actionResults.push(`${action.type}: failed - ${err.message}`);
          status = 'partial';
          errorMessage = err.message;
        }
      }

      if (actionResults.length === 0) status = 'failed';

      const executionTimeMs = Math.round(performance.now() - start);

      db.prepare(
        `INSERT INTO automation_executions (id, rule_id, workspace_id, website_id, trigger_event, actions_taken, status, error_message, execution_time_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(executionId, rule.id, workspaceId, eventData.websiteId || null, triggerType, JSON.stringify(actionResults), status, errorMessage, executionTimeMs);

      db.prepare(
        `UPDATE automation_rules SET last_triggered_at = datetime('now'), trigger_count = trigger_count + 1, updated_at = datetime('now') WHERE id = ?`
      ).run(rule.id);

      // Log protection event
      db.prepare(
        `INSERT INTO protection_events (id, workspace_id, website_id, event_type, severity, title, description, automated_action) VALUES (?, ?, ?, 'auto_remediation', 'medium', ?, ?, ?)`
      ).run(uuid(), workspaceId, eventData.websiteId || null,
        `Automation: ${rule.name}`,
        `Rule "${rule.name}" triggered by ${triggerType}`,
        JSON.stringify(actionResults));
    } catch (err) {
      console.error(`[automation] Rule ${rule.id} failed:`, err);
    }
  }
}

function evaluateConditions(conditions: AutomationCondition[], data: Record<string, any>): boolean {
  if (conditions.length === 0) return true;

  return conditions.every(condition => {
    const fieldValue = getNestedValue(data, condition.field);

    switch (condition.operator) {
      case 'equals': return fieldValue === condition.value;
      case 'not_equals': return fieldValue !== condition.value;
      case 'greater_than': return typeof fieldValue === 'number' && fieldValue > condition.value;
      case 'less_than': return typeof fieldValue === 'number' && fieldValue < condition.value;
      case 'contains': return typeof fieldValue === 'string' && fieldValue.includes(condition.value);
      case 'in': return Array.isArray(condition.value) && condition.value.includes(fieldValue);
      default: return true;
    }
  });
}

function getNestedValue(obj: Record<string, any>, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

async function executeAction(action: AutomationAction, workspaceId: string, eventData: Record<string, any>): Promise<void> {
  const db = getDb();

  switch (action.type) {
    case 'create_alert': {
      const alertType = action.config.alertType || 'warning';
      const title = action.config.title || `Automated alert: ${eventData.title || 'Event detected'}`;
      const message = action.config.message || eventData.description || 'An automated rule triggered this alert.';
      if (eventData.websiteId) {
        await createAlert(workspaceId, eventData.websiteId, eventData.issueId || null, alertType, title, message);
      }
      break;
    }

    case 'escalate_severity': {
      if (eventData.issueId) {
        db.prepare(
          `UPDATE issues SET severity = 'critical' WHERE id = ? AND severity != 'critical'`
        ).run(eventData.issueId);
      }
      break;
    }

    case 'pause_monitoring': {
      if (eventData.websiteId) {
        db.prepare(`UPDATE websites SET monitoring_enabled = 0, updated_at = datetime('now') WHERE id = ?`).run(eventData.websiteId);
      }
      break;
    }

    case 'resume_monitoring': {
      if (eventData.websiteId) {
        db.prepare(`UPDATE websites SET monitoring_enabled = 1, updated_at = datetime('now') WHERE id = ?`).run(eventData.websiteId);
      }
      break;
    }

    case 'mark_investigating': {
      if (eventData.issueId) {
        db.prepare(`UPDATE issues SET status = 'investigating' WHERE id = ? AND status = 'open'`).run(eventData.issueId);
      }
      break;
    }

    case 'log_event': {
      db.prepare(
        `INSERT INTO monitoring_activity (id, workspace_id, website_id, event_type, description, metadata) VALUES (?, ?, ?, 'automation', ?, ?)`
      ).run(uuid(), workspaceId, eventData.websiteId || null,
        action.config.message || `Automation rule triggered`,
        JSON.stringify(eventData));
      break;
    }

    case 'run_check': {
      // This would trigger an immediate check - handled by the scheduler
      if (eventData.websiteId) {
        db.prepare(`UPDATE websites SET next_check_at = datetime('now') WHERE id = ?`).run(eventData.websiteId);
      }
      break;
    }
  }
}

// Create default automation rules for a workspace
export function createDefaultRules(workspaceId: string): void {
  const db = getDb();

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM automation_rules WHERE workspace_id = ?').get(workspaceId) as any;
  if (existing?.cnt > 0) return;

  const defaultRules = [
    {
      name: 'Critical outage alert',
      description: 'Immediately alert when a website goes completely offline',
      triggerType: 'issue_detected',
      triggerConfig: {},
      conditions: [{ field: 'issueType', operator: 'equals', value: 'outage' }, { field: 'severity', operator: 'equals', value: 'critical' }],
      actions: [{ type: 'create_alert', config: { alertType: 'critical', title: 'CRITICAL: Website offline', message: 'A monitored website is completely unreachable.' } }],
      cooldownMinutes: 15,
    },
    {
      name: 'Auto-investigate repeated failures',
      description: 'Automatically mark issues as investigating after 3 consecutive failures',
      triggerType: 'issue_detected',
      triggerConfig: {},
      conditions: [{ field: 'consecutiveFailures', operator: 'greater_than', value: 3 }],
      actions: [{ type: 'mark_investigating', config: {} }, { type: 'log_event', config: { message: 'Issue auto-escalated to investigating due to repeated failures' } }],
      cooldownMinutes: 30,
    },
    {
      name: 'Anomaly notification',
      description: 'Alert when AI detects unusual behavior patterns',
      triggerType: 'anomaly_detected',
      triggerConfig: {},
      conditions: [{ field: 'severity', operator: 'in', value: ['high', 'critical'] }],
      actions: [{ type: 'create_alert', config: { alertType: 'warning', title: 'Anomaly detected', message: 'AI has detected unusual behavior on your website.' } }],
      cooldownMinutes: 60,
    },
    {
      name: 'Recovery celebration',
      description: 'Log when a website recovers from issues',
      triggerType: 'recovery_detected',
      triggerConfig: {},
      conditions: [],
      actions: [{ type: 'log_event', config: { message: 'Website has recovered and is operating normally' } }],
      cooldownMinutes: 5,
    },
  ];

  for (const rule of defaultRules) {
    db.prepare(
      `INSERT INTO automation_rules (id, workspace_id, name, description, trigger_type, trigger_config, conditions, actions, cooldown_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(uuid(), workspaceId, rule.name, rule.description, rule.triggerType,
      JSON.stringify(rule.triggerConfig), JSON.stringify(rule.conditions), JSON.stringify(rule.actions), rule.cooldownMinutes);
  }
}
