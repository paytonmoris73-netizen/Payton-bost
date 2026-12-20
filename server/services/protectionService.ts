import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import { updateBaselines, detectAnomalies, resolveAnomalies, generatePredictions, calculateHealthScore, generateInsights } from './aiEngine.js';
import { evaluateAutomationRules, createDefaultRules } from './automationEngine.js';

// Run the full AI analysis pipeline after each monitoring cycle
export async function runProtectionAnalysis(websiteId: string): Promise<void> {
  const db = getDb();
  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId) as any;
  if (!website) return;

  try {
    // Update learned baselines
    updateBaselines(websiteId);

    // Detect anomalies
    const newAnomalies = detectAnomalies(websiteId);

    // Resolve stale anomalies
    resolveAnomalies(websiteId);

    // Generate predictions
    generatePredictions(websiteId);

    // Calculate health score
    calculateHealthScore(websiteId);

    // Ensure default automation rules exist
    createDefaultRules(website.workspace_id);

    // Trigger automation rules for detected anomalies
    for (const anomaly of newAnomalies) {
      await evaluateAutomationRules(website.workspace_id, 'anomaly_detected', {
        websiteId,
        anomalyType: anomaly.anomalyType,
        severity: anomaly.severity,
        metricValue: anomaly.metricValue,
        baselineValue: anomaly.baselineValue,
        deviationFactor: anomaly.deviationFactor,
      });
    }

    // Generate workspace insights periodically
    const lastInsight = db.prepare(
      `SELECT created_at FROM insights WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 1`
    ).get(website.workspace_id) as any;

    const hoursSinceLastInsight = lastInsight
      ? (Date.now() - new Date(lastInsight.created_at).getTime()) / (1000 * 60 * 60)
      : Infinity;

    if (hoursSinceLastInsight >= 24) {
      generateInsights(website.workspace_id);
    }
  } catch (err) {
    console.error(`[protection] Analysis failed for website ${websiteId}:`, err);
  }
}

// Get protection summary for a workspace
export function getProtectionSummary(workspaceId: string): {
  protectionScore: number;
  activeAnomalies: number;
  activePredictions: number;
  automationRules: number;
  recentEvents: number;
  threatsBlocked: number;
  insightsAvailable: number;
} {
  const db = getDb();

  const websites = db.prepare(
    'SELECT id FROM websites WHERE workspace_id = ?'
  ).all(workspaceId) as any[];

  const websiteIds = websites.map(w => w.id);

  if (websiteIds.length === 0) {
    return { protectionScore: 100, activeAnomalies: 0, activePredictions: 0, automationRules: 0, recentEvents: 0, threatsBlocked: 0, insightsAvailable: 0 };
  }

  const placeholders = websiteIds.map(() => '?').join(',');

  const activeAnomalies = db.prepare(
    `SELECT COUNT(*) as cnt FROM anomalies WHERE website_id IN (${placeholders}) AND status = 'active'`
  ).get(...websiteIds) as any;

  const activePredictions = db.prepare(
    `SELECT COUNT(*) as cnt FROM predictions WHERE website_id IN (${placeholders}) AND status = 'active'`
  ).get(...websiteIds) as any;

  const automationRules = db.prepare(
    `SELECT COUNT(*) as cnt FROM automation_rules WHERE workspace_id = ? AND enabled = 1`
  ).get(workspaceId) as any;

  const recentEvents = db.prepare(
    `SELECT COUNT(*) as cnt FROM protection_events WHERE workspace_id = ? AND created_at > datetime('now', '-24 hours')`
  ).get(workspaceId) as any;

  const threatsBlocked = db.prepare(
    `SELECT COUNT(*) as cnt FROM automation_executions WHERE workspace_id = ? AND status = 'success' AND created_at > datetime('now', '-7 days')`
  ).get(workspaceId) as any;

  const insightsAvailable = db.prepare(
    `SELECT COUNT(*) as cnt FROM insights WHERE workspace_id = ? AND status = 'new'`
  ).get(workspaceId) as any;

  // Calculate overall protection score
  let protectionScore = 100;
  if ((activeAnomalies?.cnt || 0) > 0) protectionScore -= Math.min(30, (activeAnomalies.cnt) * 10);
  if ((activePredictions?.cnt || 0) > 0) protectionScore -= Math.min(20, (activePredictions.cnt) * 5);

  // Boost for having automation rules
  if ((automationRules?.cnt || 0) >= 3) protectionScore = Math.min(100, protectionScore + 5);

  return {
    protectionScore: Math.max(0, protectionScore),
    activeAnomalies: activeAnomalies?.cnt || 0,
    activePredictions: activePredictions?.cnt || 0,
    automationRules: automationRules?.cnt || 0,
    recentEvents: recentEvents?.cnt || 0,
    threatsBlocked: threatsBlocked?.cnt || 0,
    insightsAvailable: insightsAvailable?.cnt || 0,
  };
}

// Get the AI timeline showing all protection activity
export function getProtectionTimeline(workspaceId: string, limit = 50): any[] {
  const db = getDb();

  const events = db.prepare(
    `SELECT * FROM protection_events WHERE workspace_id = ? ORDER BY created_at DESC LIMIT ?`
  ).all(workspaceId, limit) as any[];

  return events.map(e => ({
    id: e.id,
    websiteId: e.website_id,
    eventType: e.event_type,
    severity: e.severity,
    title: e.title,
    description: e.description,
    automatedAction: e.automated_action ? JSON.parse(e.automated_action) : null,
    metadata: e.metadata ? JSON.parse(e.metadata) : null,
    createdAt: e.created_at,
  }));
}
