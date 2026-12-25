import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ExternalLink, Clock, Activity, AlertTriangle,
  CheckCircle2, Settings as SettingsIcon, Globe, RefreshCw, Trash2, Pause, Play
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { StatusDot } from '../ui/StatusDot';
import { Tabs } from '../ui/Tabs';
import { websites as mockWebsites, issues as mockIssues, alerts as mockAlerts, generateUptimeData, DEMO_LABEL } from '../../data/mockData';
import { formatRelativeTime, formatDate } from '../../lib/utils';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import { useData, useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { healthToStatus } from '../../lib/utils';
import { InlineError } from '../ui/InlineError';

const mockUptimeData = generateUptimeData(30);

export function WebsiteDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { backendAvailable } = useData();
  const [checkLoading, setCheckLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [actionError, setActionError] = useState('');

  const { data: apiData, loading: apiLoading, refetch } = useApi(
    () => api.websites.get(id!),
    [id]
  );

  const { data: historyData } = useApi(
    () => api.websites.history(id!, 30),
    [id]
  );

  const mockSite = mockWebsites.find(w => w.id === id);
  const siteFromApi = backendAvailable && apiData ? (apiData as any).website : null;
  const pagesFromApi = backendAvailable && apiData ? (apiData as any).pages : null;
  const checksFromApi = backendAvailable ? (historyData as any)?.checks : null;


  const site = siteFromApi ? {
    id: siteFromApi.id,
    name: siteFromApi.name,
    url: siteFromApi.url,
    status: healthToStatus(siteFromApi.health),
    uptime: siteFromApi.uptime_percent ?? '--',
    responseTime: siteFromApi.avg_response_time ?? '--',
    activeIssues: siteFromApi.active_issues ?? 0,
    lastChecked: siteFromApi.last_checked_at,
    addedDate: siteFromApi.created_at,
    monitoringEnabled: siteFromApi.monitoring_enabled === 1 || siteFromApi.monitoring_enabled === true,
    pages: (pagesFromApi || []).map((p: any) => ({
      path: p.url,
      label: p.display_name || p.url,
      status: p.last_status === 'ok' ? 'ok' : p.last_status === 'warning' ? 'warning' : p.last_status ? 'error' : 'unknown',
      lastChecked: p.last_checked_at,
    })),
  } : mockSite;

  if (!site && !apiLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '8px' }}>Website not found</h2>
        <Button variant="ghost" onClick={() => navigate('/app/websites')}>Back to Websites</Button>
      </div>
    );
  }

  if (apiLoading && backendAvailable && !site) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--color-text-tertiary)' }}>
        <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
        <p>Loading website details...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!site) return null;

  const siteIssues = !siteFromApi ? mockIssues.filter(i => i.websiteId === id) : [];
  const siteAlerts = !siteFromApi ? mockAlerts.filter(a => a.websiteId === id) : [];

  // History comes newest first; charts read left to right, oldest first.
  const availabilityChecks = checksFromApi
    ? [...checksFromApi]
        .filter((c: any) => c.check_type === 'availability' && c.status !== 'running')
        .sort((a: any, b: any) => String(a.started_at).localeCompare(String(b.started_at)))
    : null;

  const uptimeChartData = availabilityChecks
    ? availabilityChecks
        .reduce((acc: any[], c: any) => {
          const date = (c.started_at || '').slice(0, 10);
          const existing = acc.find(d => d.date === date);
          if (existing) {
            existing.total++;
            if (c.status === 'success') existing.up++;
            existing.uptime = (existing.up / existing.total) * 100;
          } else {
            acc.push({ date, total: 1, up: c.status === 'success' ? 1 : 0, uptime: c.status === 'success' ? 100 : 0 });
          }
          return acc;
        }, [])
    : mockUptimeData;

  const responseChartData = availabilityChecks
    ? availabilityChecks
        .filter((c: any) => c.response_time_ms)
        .slice(-30)
        .map((c: any) => ({ date: (c.started_at || '').slice(0, 10), responseTime: c.response_time_ms }))
    : mockUptimeData.map(d => ({ ...d, responseTime: 150 + Math.random() * ((site as any).responseTime || 300) * 1.5 }));

  const handleCheck = async () => {
    if (!backendAvailable) return;
    setCheckLoading(true);
    setActionError('');
    try { await api.websites.check(site.id); refetch(); }
    catch (e: any) { setActionError(e?.message || 'The check could not be run.'); }
    finally { setCheckLoading(false); }
  };

  const handlePauseResume = async () => {
    if (!backendAvailable || !siteFromApi) return;
    setActionLoading('pause');
    setActionError('');
    try {
      if (site.monitoringEnabled) await api.websites.pause(site.id);
      else await api.websites.resume(site.id);
      refetch();
    } catch (e: any) { setActionError(e?.message || 'Monitoring could not be changed.'); }
    finally { setActionLoading(''); }
  };

  const handleDelete = async () => {
    if (!backendAvailable) return;
    if (!confirm('Delete this website and all its monitoring data?')) return;
    setActionLoading('delete');
    setActionError('');
    try { await api.websites.delete(site.id); navigate('/app/websites'); }
    catch (e: any) { setActionError(e?.message || 'The website could not be deleted.'); }
    finally { setActionLoading(''); }
  };

  const isDemo = !siteFromApi;

  return (
    <div>
      <button
        onClick={() => navigate('/app/websites')}
        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '20px' }}
      >
        <ArrowLeft size={16} /> Back to Websites
      </button>

      <InlineError message={actionError} onDismiss={() => setActionError('')} />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: 'var(--radius-lg)',
            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Globe size={22} style={{ color: 'var(--color-primary)' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.03em' }}>{site.name}</h1>
              <Badge variant={site.status === 'healthy' ? 'success' : site.status === 'warning' ? 'warning' : site.status === 'critical' ? 'danger' : 'muted'}>
                {site.status}
              </Badge>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{site.url}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button variant="outline" size="sm" icon={<ExternalLink size={14} />} onClick={() => window.open(site.url, '_blank')}>Visit Site</Button>
          {backendAvailable && (
            <>
              <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={handleCheck} loading={checkLoading} disabled={checkLoading}>
                Check Now
              </Button>
              <Button variant="ghost" size="sm" icon={site.monitoringEnabled ? <Pause size={14} /> : <Play size={14} />}
                onClick={handlePauseResume} loading={actionLoading === 'pause'}>
                {site.monitoringEnabled ? 'Pause' : 'Resume'}
              </Button>
              <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} onClick={handleDelete}
                loading={actionLoading === 'delete'} style={{ color: 'var(--color-danger)' }}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '32px' }}>
        {[
          { label: 'Uptime', value: site.uptime === '--' ? '--' : `${site.uptime}%`, color: (site.uptime as number) > 99.5 ? 'var(--color-success)' : (site.uptime as number) > 99 ? 'var(--color-warning)' : site.uptime === '--' ? undefined : 'var(--color-danger)' },
          { label: 'Response Time', value: site.responseTime === '--' ? '--' : `${site.responseTime}ms`, color: (site.responseTime as number) < 500 ? 'var(--color-success)' : (site.responseTime as number) < 1000 ? 'var(--color-warning)' : site.responseTime === '--' ? undefined : 'var(--color-danger)' },
          { label: 'Active Issues', value: (site.activeIssues || 0).toString(), color: site.activeIssues === 0 ? 'var(--color-success)' : 'var(--color-danger)' },
          { label: 'Last Checked', value: site.lastChecked ? formatRelativeTime(site.lastChecked) : 'Never' },
          { label: 'Added', value: site.addedDate ? formatDate(site.addedDate) : '--' },
        ].map(stat => (
          <Card key={stat.label} padding="sm" style={{ padding: '16px' }}>
            <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{stat.label}</p>
            <p style={{ fontSize: '18px', fontWeight: 700, color: stat.color }}>{stat.value}</p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs tabs={[
        {
          id: 'overview',
          label: 'Overview',
          content: (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: '20px' }}>
              <Card>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Availability History</h3>
                <div style={{ height: '220px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={uptimeChartData}>
                      <defs>
                        <linearGradient id="detailUptimeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-success)" stopOpacity={0.15} />
                          <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => v.slice(5)} />
                      <YAxis domain={[96, 100]} tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                      <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px', fontSize: '12px' }} />
                      <Area type="monotone" dataKey="uptime" stroke="var(--color-success)" fill="url(#detailUptimeGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Response Time</h3>
                <div style={{ height: '220px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={responseChartData.slice(-14)}>
                      <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => v.slice(5)} />
                      <YAxis tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}ms`} />
                      <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px', fontSize: '12px' }} />
                      <Bar dataKey="responseTime" fill="var(--color-primary)" radius={[4, 4, 0, 0]} opacity={0.7} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          ),
        },
        {
          id: 'pages',
          label: 'Monitored Pages',
          count: site.pages?.length || 0,
          content: (
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(site.pages || []).map((page: any) => (
                  <div key={page.path} style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '14px 16px', borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                  }}>
                    <StatusDot status={page.status === 'ok' ? 'healthy' : page.status === 'warning' ? 'warning' : page.status === 'error' ? 'critical' : 'offline'} size={8} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: '14px', fontWeight: 500 }}>{page.label}</p>
                      <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>{site.url}{page.path}</p>
                    </div>
                    <Badge variant={page.status === 'ok' ? 'success' : page.status === 'warning' ? 'warning' : page.status === 'error' ? 'danger' : 'muted'}>
                      {page.status || 'pending'}
                    </Badge>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                      {page.lastChecked ? formatRelativeTime(page.lastChecked) : 'Not checked'}
                    </span>
                  </div>
                ))}
                {(!site.pages || site.pages.length === 0) && (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
                    No monitored pages
                  </div>
                )}
              </div>
            </Card>
          ),
        },
        {
          id: 'issues',
          label: 'Issues',
          count: siteIssues.filter(i => i.status !== 'resolved').length + (site.activeIssues || 0),
          content: (
            <Card>
              {siteIssues.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {siteIssues.map(issue => (
                    <div key={issue.id} style={{
                      padding: '16px', borderRadius: 'var(--radius-md)',
                      background: 'rgba(255,255,255,0.02)', borderLeft: `3px solid ${issue.severity === 'critical' ? 'var(--color-danger)' : issue.severity === 'warning' ? 'var(--color-warning)' : 'var(--color-info)'}`,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>{issue.title}</p>
                          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>{issue.description}</p>
                          <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '8px' }}>
                            First detected: {formatRelativeTime(issue.firstDetected)} &middot; Category: {issue.category}
                          </p>
                        </div>
                        <Badge variant={issue.status === 'resolved' ? 'success' : issue.severity === 'critical' ? 'danger' : 'warning'}>
                          {issue.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
                  {backendAvailable ? 'No issues detected for this website.' : 'No issues detected'}
                </div>
              )}
            </Card>
          ),
        },
        {
          id: 'alerts',
          label: 'Alerts',
          count: siteAlerts.length,
          content: (
            <Card>
              {siteAlerts.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {siteAlerts.map(alert => (
                    <div key={alert.id} style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '14px', borderRadius: 'var(--radius-md)',
                      background: 'rgba(255,255,255,0.02)',
                    }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '13px', fontWeight: 500 }}>{alert.title}</p>
                        <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{formatRelativeTime(alert.timestamp)}</p>
                      </div>
                      <Badge variant={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warning' : 'success'}>
                        {alert.severity}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
                  {backendAvailable ? 'No alerts for this website yet.' : 'No alerts'}
                </div>
              )}
            </Card>
          ),
        },
      ]} />

      {isDemo && <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '24px', textAlign: 'center' }}>{DEMO_LABEL}</p>}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
