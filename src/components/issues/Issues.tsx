import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusDot } from '../ui/StatusDot';
import { SearchInput } from '../ui/SearchInput';
import { Select } from '../ui/Select';
import { issues as mockIssues, DEMO_LABEL } from '../../data/mockData';
import { formatRelativeTime } from '../../lib/utils';
import { useData, useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { InlineError } from '../ui/InlineError';

function normalizeIssue(i: any, fromApi: boolean) {
  if (!fromApi) return i;
  return {
    id: i.id,
    title: i.title || `${i.issue_type} issue`,
    severity: i.severity || 'warning',
    status: i.status || 'open',
    websiteName: i.website_name || 'Unknown',
    websiteUrl: i.website_url || '',
    category: i.issue_type || 'general',
    description: i.description || '',
    firstDetected: i.first_detected_at || i.created_at,
    lastDetected: i.last_detected_at || i.created_at,
  };
}

export function Issues() {
  const { backendAvailable } = useData();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const apiParams: { status?: string; severity?: string } = {};
  if (severityFilter !== 'all') apiParams.severity = severityFilter;
  if (statusFilter !== 'all') apiParams.status = statusFilter;

  const { data: apiData, loading: apiLoading, refetch } = useApi(
    () => api.issues.list(apiParams),
    [severityFilter, statusFilter]
  );

  const rawIssues = backendAvailable && apiData
    ? (apiData as any).issues.map((i: any) => normalizeIssue(i, true))
    : mockIssues;
  const isDemo = !backendAvailable;
  const [actionError, setActionError] = useState('');

  const filtered = rawIssues.filter((issue: any) => {
    if (search && !issue.title.toLowerCase().includes(search.toLowerCase()) && !(issue.websiteName || '').toLowerCase().includes(search.toLowerCase())) return false;
    if (!backendAvailable) {
      if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
    }
    return true;
  });

  const critical = rawIssues.filter((i: any) => i.severity === 'critical' && i.status !== 'resolved').length;
  const warnings = rawIssues.filter((i: any) => i.severity === 'warning' && i.status !== 'resolved').length;
  const resolved = rawIssues.filter((i: any) => i.status === 'resolved').length;

  const handleStatusUpdate = async (issueId: string, newStatus: string) => {
    if (!backendAvailable) return;
    setUpdatingId(issueId);
    setActionError('');
    try {
      await api.issues.updateStatus(issueId, newStatus);
      refetch();
    } catch (e: any) { setActionError(e?.message || 'The issue could not be updated.'); }
    finally { setUpdatingId(null); }
  };

  return (
    <div>
      <InlineError message={actionError} onDismiss={() => setActionError('')} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Issues</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
            {isDemo ? DEMO_LABEL : `${rawIssues.length} total`}
          </p>
        </div>
        {backendAvailable && (
          <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={refetch}>Refresh</Button>
        )}
      </div>

      {/* Summary */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {[
          { label: 'Critical', count: critical, variant: 'danger' as const },
          { label: 'Warnings', count: warnings, variant: 'warning' as const },
          { label: 'Resolved', count: resolved, variant: 'success' as const },
        ].map(s => (
          <div key={s.label} style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '8px 16px', borderRadius: 'var(--radius-full)',
            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
          }}>
            <Badge variant={s.variant}>{s.count}</Badge>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search issues..." />
        <Select
          value={severityFilter}
          onChange={e => setSeverityFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Severity' },
            { value: 'critical', label: 'Critical' },
            { value: 'warning', label: 'Warning' },
            { value: 'info', label: 'Info' },
          ]}
        />
        <Select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Status' },
            { value: 'open', label: 'Open' },
            { value: 'investigating', label: 'Investigating' },
            { value: 'resolved', label: 'Resolved' },
          ]}
        />
      </div>

      {/* Loading */}
      {apiLoading && backendAvailable && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
          <p>Loading issues...</p>
        </div>
      )}

      {/* Issue list */}
      {(!apiLoading || !backendAvailable) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filtered.map((issue: any) => (
            <Card key={issue.id} padding="none">
              <div
                style={{
                  padding: '18px 20px',
                  cursor: 'pointer',
                  borderLeft: `3px solid ${issue.severity === 'critical' ? 'var(--color-danger)' : issue.severity === 'warning' ? 'var(--color-warning)' : 'var(--color-info)'}`,
                  borderRadius: 'var(--radius-lg)',
                }}
                onClick={() => setExpandedId(expandedId === issue.id ? null : issue.id)}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <StatusDot
                    status={issue.severity === 'critical' ? 'critical' : issue.severity === 'warning' ? 'warning' : 'healthy'}
                    pulse={issue.severity === 'critical' && issue.status !== 'resolved'}
                    size={10}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <h3 style={{ fontSize: '14px', fontWeight: 600 }}>{issue.title}</h3>
                      <Badge variant={issue.severity === 'critical' ? 'danger' : issue.severity === 'warning' ? 'warning' : 'info'}>
                        {issue.severity}
                      </Badge>
                      <Badge variant={issue.status === 'resolved' ? 'success' : issue.status === 'investigating' ? 'info' : 'default'}>
                        {issue.status}
                      </Badge>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                      {issue.websiteName} &middot; {issue.category} &middot; Last detected {formatRelativeTime(issue.lastDetected)}
                    </p>
                  </div>
                  {expandedId === issue.id ? <ChevronUp size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} /> : <ChevronDown size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />}
                </div>

                {expandedId === issue.id && (
                  <div style={{
                    marginTop: '16px', paddingTop: '16px',
                    borderTop: '1px solid var(--border-color)',
                  }}>
                    {issue.description && (
                      <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6, marginBottom: '12px' }}>
                        {issue.description}
                      </p>
                    )}
                    <div style={{ display: 'flex', gap: '24px', fontSize: '12px', color: 'var(--color-text-tertiary)', marginBottom: backendAvailable ? '12px' : '0' }}>
                      <span>First detected: {formatRelativeTime(issue.firstDetected)}</span>
                      <span>Category: {issue.category}</span>
                    </div>
                    {backendAvailable && issue.status !== 'resolved' && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        {issue.status === 'open' && (
                          <Button variant="ghost" size="sm" onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleStatusUpdate(issue.id, 'investigating'); }}
                            loading={updatingId === issue.id} disabled={updatingId === issue.id}>
                            Mark Investigating
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleStatusUpdate(issue.id, 'resolved'); }}
                          loading={updatingId === issue.id} disabled={updatingId === issue.id}>
                          Resolve
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {filtered.length === 0 && !apiLoading && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--color-text-tertiary)' }}>
          <AlertTriangle size={32} style={{ marginBottom: '12px', opacity: 0.3 }} />
          <p style={{ fontSize: '15px', marginBottom: '4px' }}>
            {rawIssues.length === 0 && backendAvailable ? 'No issues detected' : 'No issues found'}
          </p>
          <p style={{ fontSize: '13px' }}>
            {rawIssues.length === 0 && backendAvailable ? 'All your websites are healthy.' : 'Try adjusting your filters.'}
          </p>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
