import { v4 as uuid } from 'uuid';
import { getDb } from '../db/schema.js';
import type { CheckResult } from './monitor.js';
import { createAlert } from './alertManager.js';
import { evaluateAutomationRules } from './automationEngine.js';

const CONSECUTIVE_FAILURES_THRESHOLD = 2;
const CONSECUTIVE_SUCCESS_TO_RESOLVE = 3;

export async function detectIssues(result: CheckResult, website: any): Promise<void> {
  const db = getDb();

  if (result.checkType === 'availability') {
    if (result.status === 'error') {
      await handleFailure(website, result, 'outage', 'critical',
        `${website.name} is unreachable`,
        result.errorMessage || 'Website is not responding',
      );
    } else if (result.status === 'warning' && result.responseTimeMs && result.responseTimeMs > 5000) {
      await handleFailure(website, result, 'slow_response', 'warning',
        `${website.name} is responding slowly`,
        `Response time: ${result.responseTimeMs}ms (threshold: 5000ms)`,
      );
    } else if (result.status === 'success') {
      await handleSuccess(website, 'outage');
      await handleSuccess(website, 'slow_response');
    }
  }

  if (result.checkType === 'page' && result.pageId) {
    const page = db.prepare('SELECT * FROM monitored_pages WHERE id = ?').get(result.pageId) as any;
    const pageName = page?.display_name || result.pageId;

    if (result.status === 'error') {
      await handleFailure(website, result, 'page_down', 'critical',
        `${pageName} on ${website.name} is unavailable`,
        result.errorMessage || `The ${pageName} page is not responding`,
        result.pageId,
      );
    } else if (result.status === 'success') {
      await handleSuccess(website, 'page_down', result.pageId);
    }
  }

  if (result.checkType === 'ssl') {
    const data = result.resultData as any;
    if (result.status === 'error' && result.errorMessage?.includes('expired')) {
      await handleFailure(website, result, 'ssl_error', 'critical',
        `SSL certificate for ${website.name} has expired`,
        result.errorMessage!,
      );
    } else if (result.status === 'warning' && data?.daysUntilExpiry !== undefined) {
      await handleFailure(website, result, 'ssl_expiring', 'warning',
        `SSL certificate for ${website.name} expires soon`,
        `Certificate expires in ${data.daysUntilExpiry} days`,
      );
    } else if (result.status === 'success') {
      await handleSuccess(website, 'ssl_error');
      await handleSuccess(website, 'ssl_expiring');
    }
  }

  if (result.checkType === 'links') {
    const data = result.resultData as any;
    if (data?.brokenLinks?.length > 0) {
      for (const bl of data.brokenLinks.slice(0, 5)) {
        const fp = `broken_link:${website.id}:${bl.link}`;
        const existing = db.prepare('SELECT * FROM issues WHERE fingerprint = ? AND status != ?').get(fp, 'resolved') as any;
        if (!existing) {
          const issueId = uuid();
          db.prepare(`INSERT INTO issues (id, website_id, issue_type, severity, title, description, fingerprint, consecutive_failures)
            VALUES (?, ?, 'broken_link', 'warning', ?, ?, ?, 1)`)
            .run(issueId, website.id, `Broken link found on ${website.name}`, `Link ${bl.link} on page ${bl.page} returned ${bl.error}`, fp);
          await createAlert(website.workspace_id, website.id, issueId, 'warning',
            `Broken link: ${bl.link}`, `Found a broken link on ${website.name}: ${bl.link}`);
        } else {
          db.prepare('UPDATE issues SET last_detected_at = datetime(\'now\'), consecutive_failures = consecutive_failures + 1 WHERE id = ?').run(existing.id);
        }
      }
    }
  }
}

async function handleFailure(
  website: any, result: CheckResult, issueType: string, severity: 'critical' | 'warning' | 'info',
  title: string, description: string, pageId?: string,
): Promise<void> {
  const db = getDb();
  const fingerprint = `${issueType}:${website.id}:${pageId || 'main'}`;

  const existing = db.prepare('SELECT * FROM issues WHERE fingerprint = ? AND status != ?').get(fingerprint, 'resolved') as any;

  if (existing) {
    db.prepare('UPDATE issues SET last_detected_at = datetime(\'now\'), consecutive_failures = consecutive_failures + 1, description = ? WHERE id = ?')
      .run(description, existing.id);

    if (existing.consecutive_failures === CONSECUTIVE_FAILURES_THRESHOLD - 1) {
      await createAlert(website.workspace_id, website.id, existing.id,
        severity === 'critical' ? 'critical' : 'warning', title, description);
    }
  } else {
    const issueId = uuid();
    db.prepare(`INSERT INTO issues (id, website_id, page_id, issue_type, severity, title, description, fingerprint, consecutive_failures)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`)
      .run(issueId, website.id, pageId || null, issueType, severity, title, description, fingerprint);

    if (severity === 'critical') {
      await createAlert(website.workspace_id, website.id, issueId, 'critical', title, description);
    }

    // Trigger automation rules
    await evaluateAutomationRules(website.workspace_id, 'issue_detected', {
      websiteId: website.id,
      issueId: existing?.id || issueId,
      issueType,
      severity,
      title,
      description,
      consecutiveFailures: existing ? existing.consecutive_failures + 1 : 1,
    });
  }
}

async function handleSuccess(website: any, issueType: string, pageId?: string): Promise<void> {
  const db = getDb();
  const fingerprint = `${issueType}:${website.id}:${pageId || 'main'}`;

  const existing = db.prepare('SELECT * FROM issues WHERE fingerprint = ? AND status != ?').get(fingerprint, 'resolved') as any;
  if (!existing) return;

  const recentChecks = db.prepare(
    `SELECT status FROM check_runs WHERE website_id = ? AND check_type = ? ORDER BY started_at DESC LIMIT ?`
  ).all(website.id, issueType === 'outage' || issueType === 'slow_response' ? 'availability' : 'page', CONSECUTIVE_SUCCESS_TO_RESOLVE) as any[];

  const allSuccess = recentChecks.length >= CONSECUTIVE_SUCCESS_TO_RESOLVE &&
    recentChecks.every(c => c.status === 'success');

  if (allSuccess) {
    db.prepare('UPDATE issues SET status = ?, resolved_at = datetime(\'now\') WHERE id = ?').run('resolved', existing.id);
    await createAlert(website.workspace_id, website.id, existing.id, 'resolved',
      `Resolved: ${existing.title}`, `${existing.title} has been resolved after ${CONSECUTIVE_SUCCESS_TO_RESOLVE} consecutive successful checks.`);

    await evaluateAutomationRules(website.workspace_id, 'recovery_detected', {
      websiteId: website.id,
      issueId: existing.id,
      issueType,
      title: existing.title,
    });
  }
}
