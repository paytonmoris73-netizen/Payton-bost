import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';

export interface AnomalyResult {
  id: string;
  websiteId: string;
  anomalyType: string;
  severity: string;
  metricValue: number;
  baselineValue: number;
  deviationFactor: number;
  description: string;
}

// Calculate or update performance baselines for a website
export function updateBaselines(websiteId: string): void {
  const db = getDb();
  const metrics: { type: string; query: string; valueExtractor: (rows: any[]) => { mean: number; stddev: number; count: number } }[] = [
    {
      type: 'response_time',
      query: `SELECT response_time_ms as val FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-7 days') ORDER BY started_at DESC LIMIT 200`,
      valueExtractor: extractStats,
    },
    {
      type: 'error_rate',
      query: `SELECT CASE WHEN status = 'error' THEN 1.0 ELSE 0.0 END as val FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND started_at > datetime('now', '-7 days') ORDER BY started_at DESC LIMIT 200`,
      valueExtractor: extractStats,
    },
  ];

  for (const metric of metrics) {
    const rows = db.prepare(metric.query).all(websiteId) as any[];
    if (rows.length < 10) continue;

    const stats = metric.valueExtractor(rows);
    const existing = db.prepare(
      'SELECT id FROM performance_baselines WHERE website_id = ? AND metric_type = ?'
    ).get(websiteId, metric.type) as any;

    if (existing) {
      db.prepare(
        `UPDATE performance_baselines SET baseline_mean = ?, baseline_stddev = ?, sample_count = ?, last_calculated_at = datetime('now') WHERE id = ?`
      ).run(stats.mean, stats.stddev, stats.count, existing.id);
    } else {
      db.prepare(
        `INSERT INTO performance_baselines (id, website_id, metric_type, baseline_mean, baseline_stddev, sample_count) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(uuid(), websiteId, metric.type, stats.mean, stats.stddev, stats.count);
    }
  }
}

function extractStats(rows: any[]): { mean: number; stddev: number; count: number } {
  const values = rows.map(r => r.val as number).filter(v => v != null);
  if (values.length === 0) return { mean: 0, stddev: 0, count: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
  return { mean, stddev: Math.sqrt(variance), count: values.length };
}

// Detect anomalies based on current check results vs baselines
export function detectAnomalies(websiteId: string): AnomalyResult[] {
  const db = getDb();
  const anomalies: AnomalyResult[] = [];

  const baselines = db.prepare(
    'SELECT * FROM performance_baselines WHERE website_id = ?'
  ).all(websiteId) as any[];

  if (baselines.length === 0) return anomalies;

  // Check response time anomalies
  const rtBaseline = baselines.find(b => b.metric_type === 'response_time');
  if (rtBaseline && rtBaseline.baseline_stddev > 0) {
    const recentRt = db.prepare(
      `SELECT AVG(response_time_ms) as avg_rt FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-30 minutes')`
    ).get(websiteId) as any;

    if (recentRt?.avg_rt) {
      const deviation = (recentRt.avg_rt - rtBaseline.baseline_mean) / rtBaseline.baseline_stddev;

      if (deviation > 3) {
        const severity = deviation > 5 ? 'critical' : deviation > 4 ? 'high' : 'medium';
        const anomalyType = deviation > 4 ? 'response_time_spike' : 'response_time_degradation';

        const existing = db.prepare(
          `SELECT id FROM anomalies WHERE website_id = ? AND anomaly_type = ? AND status = 'active' AND detected_at > datetime('now', '-2 hours')`
        ).get(websiteId, anomalyType) as any;

        if (!existing) {
          const id = uuid();
          db.prepare(
            `INSERT INTO anomalies (id, website_id, anomaly_type, severity, metric_value, baseline_value, deviation_factor, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(id, websiteId, anomalyType, severity, recentRt.avg_rt, rtBaseline.baseline_mean, Math.round(deviation * 100) / 100,
            `Response time ${Math.round(recentRt.avg_rt)}ms is ${Math.round(deviation * 10) / 10}x standard deviations above the baseline of ${Math.round(rtBaseline.baseline_mean)}ms`);

          anomalies.push({ id, websiteId, anomalyType, severity, metricValue: recentRt.avg_rt, baselineValue: rtBaseline.baseline_mean, deviationFactor: deviation, description: '' });
        }
      }
    }
  }

  // Check error rate anomalies
  const erBaseline = baselines.find(b => b.metric_type === 'error_rate');
  if (erBaseline) {
    const recentErrors = db.prepare(
      `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND started_at > datetime('now', '-1 hour')`
    ).get(websiteId) as any;

    if (recentErrors?.total >= 3) {
      const currentRate = recentErrors.errors / recentErrors.total;
      const threshold = Math.max(erBaseline.baseline_mean + 3 * erBaseline.baseline_stddev, 0.3);

      if (currentRate > threshold && currentRate > erBaseline.baseline_mean + 0.1) {
        const existing = db.prepare(
          `SELECT id FROM anomalies WHERE website_id = ? AND anomaly_type = 'error_rate_spike' AND status = 'active' AND detected_at > datetime('now', '-2 hours')`
        ).get(websiteId) as any;

        if (!existing) {
          const id = uuid();
          const severity = currentRate > 0.8 ? 'critical' : currentRate > 0.5 ? 'high' : 'medium';
          db.prepare(
            `INSERT INTO anomalies (id, website_id, anomaly_type, severity, metric_value, baseline_value, deviation_factor, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(id, websiteId, 'error_rate_spike', severity, currentRate, erBaseline.baseline_mean, Math.round((currentRate / Math.max(erBaseline.baseline_mean, 0.01)) * 100) / 100,
            `Error rate ${Math.round(currentRate * 100)}% is significantly above the baseline of ${Math.round(erBaseline.baseline_mean * 100)}%`);

          anomalies.push({ id, websiteId, anomalyType: 'error_rate_spike', severity, metricValue: currentRate, baselineValue: erBaseline.baseline_mean, deviationFactor: 0, description: '' });
        }
      }
    }
  }

  return anomalies;
}

// Auto-resolve anomalies when metrics return to normal
export function resolveAnomalies(websiteId: string): void {
  const db = getDb();
  const activeAnomalies = db.prepare(
    `SELECT * FROM anomalies WHERE website_id = ? AND status = 'active'`
  ).all(websiteId) as any[];

  for (const anomaly of activeAnomalies) {
    let resolved = false;

    if (anomaly.anomaly_type === 'response_time_spike' || anomaly.anomaly_type === 'response_time_degradation') {
      const recent = db.prepare(
        `SELECT AVG(response_time_ms) as avg_rt FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-15 minutes')`
      ).get(websiteId) as any;

      const baseline = db.prepare(
        `SELECT baseline_mean, baseline_stddev FROM performance_baselines WHERE website_id = ? AND metric_type = 'response_time'`
      ).get(websiteId) as any;

      if (recent?.avg_rt && baseline) {
        const deviation = (recent.avg_rt - baseline.baseline_mean) / Math.max(baseline.baseline_stddev, 1);
        if (deviation < 2) resolved = true;
      }
    }

    if (anomaly.anomaly_type === 'error_rate_spike') {
      const recent = db.prepare(
        `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND started_at > datetime('now', '-30 minutes')`
      ).get(websiteId) as any;

      if (recent?.total >= 3 && (recent.errors / recent.total) < 0.1) {
        resolved = true;
      }
    }

    if (resolved) {
      db.prepare(`UPDATE anomalies SET status = 'resolved', resolved_at = datetime('now') WHERE id = ?`).run(anomaly.id);
    }
  }
}

// Generate predictions about future problems
export function generatePredictions(websiteId: string): void {
  const db = getDb();
  const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(websiteId) as any;
  if (!website) return;

  // SSL expiry prediction
  const lastSsl = db.prepare(
    `SELECT result_data FROM check_runs WHERE website_id = ? AND check_type = 'ssl' AND status IN ('success', 'warning') ORDER BY started_at DESC LIMIT 1`
  ).get(websiteId) as any;

  if (lastSsl?.result_data) {
    try {
      const data = JSON.parse(lastSsl.result_data);
      if (data.daysUntilExpiry !== undefined && data.daysUntilExpiry <= 30 && data.daysUntilExpiry > 0) {
        const existing = db.prepare(
          `SELECT id FROM predictions WHERE website_id = ? AND prediction_type = 'ssl_expiry' AND status = 'active'`
        ).get(websiteId) as any;

        if (!existing) {
          const severity = data.daysUntilExpiry <= 7 ? 'critical' : data.daysUntilExpiry <= 14 ? 'high' : 'medium';
          const predictedAt = new Date(Date.now() + data.daysUntilExpiry * 86400000).toISOString();
          db.prepare(
            `INSERT INTO predictions (id, website_id, prediction_type, severity, title, description, predicted_at, confidence, recommendation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(uuid(), websiteId, 'ssl_expiry', severity,
            `SSL certificate expires in ${data.daysUntilExpiry} days`,
            `The SSL certificate for ${website.name} will expire on ${data.validTo}. This will cause browser security warnings and potential loss of customer trust.`,
            predictedAt, 0.95,
            'Renew the SSL certificate before expiration. Contact your hosting provider or certificate authority to initiate renewal.');
        }
      }
    } catch {}
  }

  // Performance degradation trend
  const rtTrend = db.prepare(
    `SELECT AVG(response_time_ms) as avg_rt, strftime('%Y-%m-%d %H', started_at) as hour
     FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-48 hours')
     GROUP BY hour ORDER BY hour`
  ).all(websiteId) as any[];

  if (rtTrend.length >= 12) {
    const firstHalf = rtTrend.slice(0, Math.floor(rtTrend.length / 2));
    const secondHalf = rtTrend.slice(Math.floor(rtTrend.length / 2));
    const firstAvg = firstHalf.reduce((a: number, r: any) => a + r.avg_rt, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a: number, r: any) => a + r.avg_rt, 0) / secondHalf.length;

    if (secondAvg > firstAvg * 1.5 && secondAvg > 1000) {
      const existing = db.prepare(
        `SELECT id FROM predictions WHERE website_id = ? AND prediction_type = 'performance_degradation' AND status = 'active'`
      ).get(websiteId) as any;

      if (!existing) {
        db.prepare(
          `INSERT INTO predictions (id, website_id, prediction_type, severity, title, description, confidence, recommendation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(uuid(), websiteId, 'performance_degradation', 'medium',
          `Performance degrading on ${website.name}`,
          `Average response time has increased from ${Math.round(firstAvg)}ms to ${Math.round(secondAvg)}ms over the past 48 hours. This trend may indicate growing server load or infrastructure issues.`,
          0.7,
          'Investigate server resources, check for increased traffic, review recent deployments, and consider scaling infrastructure.');
      }
    }
  }

  // Potential outage prediction based on error clustering
  const errorClusters = db.prepare(
    `SELECT COUNT(*) as err_count FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND status = 'error' AND started_at > datetime('now', '-6 hours')`
  ).get(websiteId) as any;

  const totalChecks = db.prepare(
    `SELECT COUNT(*) as total FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND started_at > datetime('now', '-6 hours')`
  ).get(websiteId) as any;

  if (totalChecks?.total >= 5 && errorClusters?.err_count >= 2) {
    const errorRate = errorClusters.err_count / totalChecks.total;
    if (errorRate >= 0.2 && errorRate < 0.8) {
      const existing = db.prepare(
        `SELECT id FROM predictions WHERE website_id = ? AND prediction_type = 'potential_outage' AND status = 'active'`
      ).get(websiteId) as any;

      if (!existing) {
        db.prepare(
          `INSERT INTO predictions (id, website_id, prediction_type, severity, title, description, confidence, recommendation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(uuid(), websiteId, 'potential_outage', 'high',
          `${website.name} showing signs of instability`,
          `${errorClusters.err_count} errors in the last 6 hours (${Math.round(errorRate * 100)}% error rate). The website may be heading toward a full outage.`,
          0.6,
          'Check server health immediately. Review error logs, restart services if needed, and prepare a failover plan.');
      }
    }
  }
}

// Calculate composite health score for a website
export function calculateHealthScore(websiteId: string): {
  overall: number;
  availability: number;
  performance: number;
  security: number;
  seo: number;
  factors: { name: string; impact: 'positive' | 'negative' | 'neutral'; detail: string }[];
} {
  const db = getDb();
  const factors: { name: string; impact: 'positive' | 'negative' | 'neutral'; detail: string }[] = [];

  // Availability score (last 24 hours)
  const availChecks = db.prepare(
    `SELECT status FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND started_at > datetime('now', '-24 hours')`
  ).all(websiteId) as any[];

  let availabilityScore = 100;
  if (availChecks.length > 0) {
    const successRate = availChecks.filter(c => c.status === 'success').length / availChecks.length;
    availabilityScore = Math.round(successRate * 100);
    if (successRate >= 0.99) factors.push({ name: 'Excellent uptime', impact: 'positive', detail: `${Math.round(successRate * 100)}% uptime in last 24h` });
    else if (successRate < 0.95) factors.push({ name: 'Availability issues', impact: 'negative', detail: `${Math.round(successRate * 100)}% uptime in last 24h` });
  }

  // Performance score
  const rtStats = db.prepare(
    `SELECT AVG(response_time_ms) as avg_rt, MAX(response_time_ms) as max_rt FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-24 hours')`
  ).get(websiteId) as any;

  let performanceScore = 100;
  if (rtStats?.avg_rt) {
    if (rtStats.avg_rt < 500) performanceScore = 100;
    else if (rtStats.avg_rt < 1000) performanceScore = 85;
    else if (rtStats.avg_rt < 2000) performanceScore = 70;
    else if (rtStats.avg_rt < 3000) performanceScore = 50;
    else if (rtStats.avg_rt < 5000) performanceScore = 30;
    else performanceScore = 10;

    if (rtStats.avg_rt < 500) factors.push({ name: 'Fast response times', impact: 'positive', detail: `Average ${Math.round(rtStats.avg_rt)}ms` });
    else if (rtStats.avg_rt > 2000) factors.push({ name: 'Slow response times', impact: 'negative', detail: `Average ${Math.round(rtStats.avg_rt)}ms` });
  }

  // Security score
  let securityScore = 70;
  const sslCheck = db.prepare(
    `SELECT status, result_data FROM check_runs WHERE website_id = ? AND check_type = 'ssl' ORDER BY started_at DESC LIMIT 1`
  ).get(websiteId) as any;

  if (sslCheck) {
    if (sslCheck.status === 'success') {
      securityScore = 100;
      factors.push({ name: 'Valid SSL certificate', impact: 'positive', detail: 'Certificate is current' });
    } else if (sslCheck.status === 'warning') {
      securityScore = 60;
      factors.push({ name: 'SSL certificate expiring soon', impact: 'negative', detail: 'Renew before expiration' });
    } else {
      securityScore = 20;
      factors.push({ name: 'SSL certificate issues', impact: 'negative', detail: 'Certificate expired or invalid' });
    }
  }

  // SEO score based on scan data
  let seoScore = 75;
  const website = db.prepare('SELECT url FROM websites WHERE id = ?').get(websiteId) as any;
  if (website?.url?.startsWith('https://')) {
    seoScore += 10;
  }

  // Check for open issues
  const openIssues = db.prepare(
    `SELECT COUNT(*) as cnt FROM issues WHERE website_id = ? AND status != 'resolved'`
  ).get(websiteId) as any;

  if (openIssues?.cnt > 0) {
    factors.push({ name: 'Open issues', impact: 'negative', detail: `${openIssues.cnt} unresolved issue(s)` });
  } else {
    factors.push({ name: 'No open issues', impact: 'positive', detail: 'All issues resolved' });
  }

  // Check for active anomalies
  const activeAnomalies = db.prepare(
    `SELECT COUNT(*) as cnt FROM anomalies WHERE website_id = ? AND status = 'active'`
  ).get(websiteId) as any;

  if (activeAnomalies?.cnt > 0) {
    factors.push({ name: 'Active anomalies', impact: 'negative', detail: `${activeAnomalies.cnt} anomaly/anomalies detected` });
  }

  const overall = Math.round(
    availabilityScore * 0.35 +
    performanceScore * 0.3 +
    securityScore * 0.2 +
    seoScore * 0.15
  );

  // Store the score
  db.prepare(
    `INSERT INTO health_scores (id, website_id, overall_score, availability_score, performance_score, security_score, seo_score, factors) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(uuid(), websiteId, overall, availabilityScore, performanceScore, securityScore, seoScore, JSON.stringify(factors));

  return { overall, availability: availabilityScore, performance: performanceScore, security: securityScore, seo: seoScore, factors };
}

// Generate smart insights for the workspace
export function generateInsights(workspaceId: string): void {
  const db = getDb();

  const websites = db.prepare(
    'SELECT * FROM websites WHERE workspace_id = ?'
  ).all(workspaceId) as any[];

  if (websites.length === 0) return;

  // Performance trend insight
  for (const website of websites) {
    const weeklyAvgRt = db.prepare(
      `SELECT AVG(response_time_ms) as avg_rt FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-7 days')`
    ).get(website.id) as any;

    const prevWeekAvgRt = db.prepare(
      `SELECT AVG(response_time_ms) as avg_rt FROM check_runs WHERE website_id = ? AND check_type = 'availability' AND response_time_ms IS NOT NULL AND started_at > datetime('now', '-14 days') AND started_at <= datetime('now', '-7 days')`
    ).get(website.id) as any;

    if (weeklyAvgRt?.avg_rt && prevWeekAvgRt?.avg_rt) {
      const change = ((weeklyAvgRt.avg_rt - prevWeekAvgRt.avg_rt) / prevWeekAvgRt.avg_rt) * 100;

      if (Math.abs(change) > 20) {
        const existing = db.prepare(
          `SELECT id FROM insights WHERE website_id = ? AND insight_type = 'performance_trend' AND status = 'new' AND created_at > datetime('now', '-7 days')`
        ).get(website.id) as any;

        if (!existing) {
          const improving = change < 0;
          db.prepare(
            `INSERT INTO insights (id, workspace_id, website_id, insight_type, priority, title, body, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', '+7 days'))`
          ).run(uuid(), workspaceId, website.id, 'performance_trend',
            improving ? 'low' : 'high',
            improving ? `${website.name} performance improved ${Math.round(Math.abs(change))}%` : `${website.name} performance declined ${Math.round(change)}%`,
            improving
              ? `Average response time dropped from ${Math.round(prevWeekAvgRt.avg_rt)}ms to ${Math.round(weeklyAvgRt.avg_rt)}ms this week.`
              : `Average response time increased from ${Math.round(prevWeekAvgRt.avg_rt)}ms to ${Math.round(weeklyAvgRt.avg_rt)}ms this week. Consider investigating server performance.`);
        }
      }
    }
  }

  // Reliability summary
  const totalChecks = db.prepare(
    `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as success FROM check_runs cr JOIN websites w ON w.id = cr.website_id WHERE w.workspace_id = ? AND cr.started_at > datetime('now', '-7 days')`
  ).get(workspaceId) as any;

  if (totalChecks?.total >= 50) {
    const uptimeRate = totalChecks.success / totalChecks.total;
    const existing = db.prepare(
      `SELECT id FROM insights WHERE workspace_id = ? AND insight_type = 'reliability_summary' AND created_at > datetime('now', '-7 days')`
    ).get(workspaceId) as any;

    if (!existing) {
      db.prepare(
        `INSERT INTO insights (id, workspace_id, insight_type, priority, title, body, expires_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', '+7 days'))`
      ).run(uuid(), workspaceId, 'reliability_summary', 'low',
        `Weekly reliability: ${Math.round(uptimeRate * 100)}% across all websites`,
        `LeadGuard ran ${totalChecks.total} checks this week with an overall success rate of ${Math.round(uptimeRate * 100)}%. ${totalChecks.total - totalChecks.success} check(s) returned errors.`);
    }
  }
}

// Content change detection
export function detectContentChanges(websiteId: string, pageUrl: string, html: string): boolean {
  const db = getDb();
  const contentHash = simpleHash(html);

  const lastSnapshot = db.prepare(
    `SELECT content_hash FROM content_snapshots WHERE website_id = ? AND page_url = ? ORDER BY snapshot_at DESC LIMIT 1`
  ).get(websiteId, pageUrl) as any;

  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || null;
  const metaDesc = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i)?.[1] || null;
  const wordCount = html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const linkCount = (html.match(/href=/gi) || []).length;

  db.prepare(
    `INSERT INTO content_snapshots (id, website_id, page_url, content_hash, title, meta_description, word_count, link_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(uuid(), websiteId, pageUrl, contentHash, title, metaDesc, wordCount, linkCount);

  if (lastSnapshot && lastSnapshot.content_hash !== contentHash) {
    return true;
  }

  return false;
}

function simpleHash(str: string): string {
  let hash = 0;
  const stripped = str.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < stripped.length; i++) {
    const char = stripped.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}
