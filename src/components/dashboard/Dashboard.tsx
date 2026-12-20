import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe, AlertTriangle, CheckCircle2, Activity, ArrowRight,
  TrendingUp, TrendingDown, Clock, Zap, Plus, Scan, FileText,
  ArrowUpRight, Shield
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusDot } from '../ui/StatusDot';
import { websites as demoWebsites, issues as demoIssues, alerts as demoAlerts, weeklyStats as demoWeeklyStats, DEMO_LABEL, generateUptimeData } from '../../data/mockData';
import { formatRelativeTime } from '../../lib/utils';
import { useData, useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const demoUptimeData = generateUptimeData(14);

export function Dashboard() {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState('7d');
  const { backendAvailable } = useData();

  const { data: statsData } = useApi(() => api.dashboard.stats(), []);
  const { data: uptimeHistoryData } = useApi(() => api.dashboard.uptimeHistory(timeRange === '30d' ? 30 : timeRange === '14d' ? 14 : 7), [timeRange]);
  const { data: alertsData } = useApi(() => api.alerts.list(), []);
  const { data: websitesData } = useApi(() => api.websites.list(), []);

  const websites = backendAvailable && websitesData ? websitesData.websites : demoWebsites;
  const alerts = backendAvailable && alertsData ? alertsData.alerts : demoAlerts;
  const uptimeData = backendAvailable && uptimeHistoryData?.data?.length ? uptimeHistoryData.data : demoUptimeData;

  const healthyCount = backendAvailable && statsData ? statsData.healthyWebsites : demoWebsites.filter(w => w.status === 'healthy').length;
  const totalWebsites = backendAvailable && statsData ? statsData.totalWebsites : demoWebsites.length;
  const activeIssueCount = backendAvailable && statsData ? statsData.activeIssues : demoIssues.filter(i => i.status !== 'resolved').length;
  const uptimeAvg = backendAvailable && statsData?.uptimePercent != null ? statsData.uptimePercent : demoWeeklyStats.uptimeAvg;
  const unreadAlerts = alerts.filter((a: any) => !a.read && a.read !== 1);
  const healthPct = totalWebsites > 0 ? Math.round((healthyCount / totalWebsites) * 100) : 100;

  const weeklyStats = backendAvailable && statsData ? {
    checksPerformed: statsData.checksPerformed || 0,
    issuesDetected: statsData.issuesDetected7d || 0,
    issuesResolved: statsData.issuesResolved7d || 0,
    avgResponseTime: statsData.avgResponseTime || 0,
    uptimeAvg,
  } : demoWeeklyStats;

  const isDemo = !backendAvailable;

  return (
    <div>
      {/* Welcome header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '4px' }}>
            Welcome back, Payton!
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
            Your websites are looking great today.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <select
            value={timeRange}
            onChange={e => setTimeRange(e.target.value)}
            style={{
              height: '36px', padding: '0 32px 0 12px', fontSize: '13px',
              background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-md)', color: 'var(--color-text)',
              appearance: 'none', cursor: 'pointer',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8a9a' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
            }}
          >
            <option value="7d" style={{ background: 'var(--color-bg-elevated)' }}>Last 7 days</option>
            <option value="14d" style={{ background: 'var(--color-bg-elevated)' }}>Last 14 days</option>
            <option value="30d" style={{ background: 'var(--color-bg-elevated)' }}>Last 30 days</option>
          </select>
        </div>
      </div>

      {/* Stat cards with trend indicators */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Website Health</p>
              <p style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--color-success)' }}>{healthPct}%</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                <TrendingUp size={12} style={{ color: 'var(--color-success)' }} />
                <span style={{ fontSize: '12px', color: 'var(--color-success)', fontWeight: 500 }}>+2.1%</span>
              </div>
            </div>
            <div style={{ width: '42px', height: '42px', borderRadius: 'var(--radius-md)', background: 'var(--color-success-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={20} style={{ color: 'var(--color-success)' }} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Monitored Sites</p>
              <p style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em' }}>{totalWebsites}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                <TrendingUp size={12} style={{ color: 'var(--color-success)' }} />
                <span style={{ fontSize: '12px', color: 'var(--color-success)', fontWeight: 500 }}>+0</span>
              </div>
            </div>
            <div style={{ width: '42px', height: '42px', borderRadius: 'var(--radius-md)', background: 'var(--color-info-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Globe size={20} style={{ color: 'var(--color-info)' }} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Issues</p>
              <p style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em', color: activeIssueCount > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>{activeIssueCount}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                <TrendingDown size={12} style={{ color: 'var(--color-danger)' }} />
                <span style={{ fontSize: '12px', color: 'var(--color-danger)', fontWeight: 500 }}>-1</span>
              </div>
            </div>
            <div style={{ width: '42px', height: '42px', borderRadius: 'var(--radius-md)', background: 'var(--color-danger-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={20} style={{ color: 'var(--color-danger)' }} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Uptime</p>
              <p style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em' }}>{uptimeAvg}%</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                <TrendingUp size={12} style={{ color: 'var(--color-success)' }} />
                <span style={{ fontSize: '12px', color: 'var(--color-success)', fontWeight: 500 }}>+0.1%</span>
              </div>
            </div>
            <div style={{ width: '42px', height: '42px', borderRadius: 'var(--radius-md)', background: 'var(--color-primary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={20} style={{ color: 'var(--color-primary)' }} />
            </div>
          </div>
        </Card>
      </div>

      {/* Chart + Quick Actions row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '20px', marginBottom: '24px' }}>
        {/* Health Overview chart */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.01em' }}>Website Health Overview</h2>
            <select
              style={{
                height: '30px', padding: '0 24px 0 10px', fontSize: '12px',
                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-sm)', color: 'var(--color-text-secondary)',
                appearance: 'none', cursor: 'pointer',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%238a8a9a' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center',
              }}
            >
              <option style={{ background: 'var(--color-bg-elevated)' }}>7 days</option>
              <option style={{ background: 'var(--color-bg-elevated)' }}>14 days</option>
              <option style={{ background: 'var(--color-bg-elevated)' }}>30 days</option>
            </select>
          </div>
          <div style={{ height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={uptimeData}>
                <defs>
                  <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#5a5a6a' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={v => {
                    const d = new Date(v);
                    return d.toLocaleDateString('en-US', { weekday: 'short' });
                  }}
                />
                <YAxis domain={[96, 100]} tick={{ fontSize: 11, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip
                  contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: 'var(--color-text-secondary)' }}
                  formatter={(value: unknown) => [`${Number(value).toFixed(2)}%`, 'Uptime']}
                />
                <Area type="monotone" dataKey="uptime" stroke="#34d399" fill="url(#healthGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { icon: <Plus size={16} />, label: 'Add Website', action: () => navigate('/app/websites') },
                { icon: <Scan size={16} />, label: 'Run Scan', action: () => navigate('/app/scanner') },
                { icon: <FileText size={16} />, label: 'View Reports', action: () => navigate('/app/reports') },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={item.action}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '12px 14px', borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.03)',
                    fontSize: '13px', fontWeight: 500,
                    color: 'var(--color-text-secondary)',
                    transition: 'all var(--transition-fast)', width: '100%', textAlign: 'left',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.color = 'var(--color-text)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLElement).style.color = 'var(--color-text-secondary)'; }}
                >
                  <span style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--color-primary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)', flexShrink: 0 }}>
                    {item.icon}
                  </span>
                  {item.label}
                  <Plus size={14} style={{ marginLeft: 'auto', opacity: 0.4 }} />
                </button>
              ))}
            </div>
          </Card>

          {/* Plan card */}
          <Card style={{ background: 'linear-gradient(135deg, rgba(74,124,255,0.08) 0%, rgba(124,58,237,0.05) 100%)', borderColor: 'rgba(74,124,255,0.15)' }}>
            <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginBottom: '4px' }}>Current Plan</p>
            <p style={{ fontSize: '16px', fontWeight: 600, marginBottom: '2px' }}>Professional Plan</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>$19/month</span>
              <Badge variant="success" size="sm">Active</Badge>
            </div>
          </Card>
        </div>
      </div>

      {/* Alerts + Weekly Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Recent Alerts */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600 }}>Recent Alerts</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/app/alerts')}>
              View all <ArrowRight size={14} />
            </Button>
          </div>
          {alerts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {alerts.slice(0, 3).map((alert: any) => {
                const isRead = alert.read === true || alert.read === 1;
                const severity = alert.severity || alert.alert_type || 'info';
                const timestamp = alert.timestamp || alert.created_at;
                const siteName = alert.websiteName || alert.website_name || '';
                return (
                  <div
                    key={alert.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '12px', borderRadius: 'var(--radius-md)',
                      background: !isRead ? 'rgba(74,124,255,0.03)' : 'transparent',
                      cursor: 'pointer',
                    }}
                    onClick={() => navigate('/app/alerts')}
                  >
                    <StatusDot status={severity === 'critical' ? 'critical' : severity === 'warning' ? 'warning' : 'healthy'} pulse={severity === 'critical'} size={8} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '13px', fontWeight: !isRead ? 500 : 400 }}>{alert.title}</p>
                      <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
                        {siteName}{timestamp ? ` · ${formatRelativeTime(timestamp)}` : ''}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" style={{ fontSize: '12px', padding: '4px 8px', height: 'auto' }}>View</Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--color-success-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                <CheckCircle2 size={24} style={{ color: 'var(--color-success)' }} />
              </div>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>No new alerts</p>
            </div>
          )}
        </Card>

        {/* Weekly Summary */}
        <Card>
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Weekly Summary</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', padding: '16px', borderRadius: 'var(--radius-md)', background: 'rgba(52,211,153,0.04)' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--color-success-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '2px solid var(--color-success)' }}>
              <TrendingUp size={22} style={{ color: 'var(--color-success)' }} />
            </div>
            <div>
              <p style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--color-success)' }}>{weeklyStats.uptimeAvg}%</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Average Uptime</span>
                <TrendingUp size={12} style={{ color: 'var(--color-success)' }} />
                <span style={{ fontSize: '12px', color: 'var(--color-success)' }}>+0.1%</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { label: 'Checks Run', value: weeklyStats.checksPerformed.toLocaleString(), icon: <Activity size={14} /> },
              { label: 'Issues Found', value: weeklyStats.issuesDetected.toString(), icon: <AlertTriangle size={14} /> },
              { label: 'Issues Fixed', value: weeklyStats.issuesResolved.toString(), icon: <CheckCircle2 size={14} /> },
              { label: 'Avg Response', value: `${weeklyStats.avgResponseTime}ms`, icon: <Zap size={14} /> },
            ].map(stat => (
              <div key={stat.label} style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', color: 'var(--color-text-tertiary)' }}>
                  {stat.icon}
                  <span style={{ fontSize: '11px' }}>{stat.label}</span>
                </div>
                <span style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.02em' }}>{stat.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Website Status */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600 }}>Website Status</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/app/websites')}>
            View all <ArrowRight size={14} />
          </Button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                {['Website', 'Health', 'Last Checked', 'Issues', 'Status'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 500, color: 'var(--color-text-tertiary)', fontSize: '12px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {websites.map((site: any) => {
                const health = site.health || site.status || 'unknown';
                const isEnabled = site.monitoring_enabled ?? site.monitoringEnabled ?? true;
                const issues = site.active_issues ?? site.activeIssues ?? 0;
                const lastChecked = site.last_checked_at || site.lastChecked;
                return (
                  <tr
                    key={site.id}
                    style={{ borderBottom: '1px solid var(--border-color)', cursor: 'pointer' }}
                    onClick={() => navigate(`/app/websites/${site.id}`)}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                  >
                    <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <StatusDot status={health} size={8} />
                      <span style={{ fontWeight: 500 }}>{site.name}</span>
                    </td>
                    <td style={{ padding: '12px' }}>{site.uptime ? `${site.uptime}%` : '—'}</td>
                    <td style={{ padding: '12px', color: 'var(--color-text-tertiary)' }}>{lastChecked ? formatRelativeTime(lastChecked) : '—'}</td>
                    <td style={{ padding: '12px', color: issues > 0 ? 'var(--color-danger)' : undefined }}>{issues}</td>
                    <td style={{ padding: '12px' }}>
                      <Badge variant={isEnabled ? 'success' : 'muted'} size="sm">
                        {isEnabled ? 'Active' : 'Paused'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {isDemo && <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '20px', textAlign: 'center' }}>{DEMO_LABEL}</p>}

      {/* Responsive override */}
      <style>{`
        @media (max-width: 900px) {
          div[style*="grid-template-columns: 1fr 280px"] { grid-template-columns: 1fr !important; }
          div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
