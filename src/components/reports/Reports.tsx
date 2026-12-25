import { useState } from 'react';
import { FileText, Download, Calendar, TrendingUp, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import { Tabs } from '../ui/Tabs';
import { websites, issues, weeklyStats, generateUptimeData, DEMO_LABEL } from '../../data/mockData';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const monthlyData = generateUptimeData(30);

export function Reports() {
  const [period, setPeriod] = useState('week');

  const issuesByCategory = [
    { name: 'Availability', value: 3, color: '#f87171' },
    { name: 'Forms', value: 2, color: '#fbbf24' },
    { name: 'Links', value: 1, color: '#60a5fa' },
    { name: 'Performance', value: 1, color: '#a78bfa' },
    { name: 'Content', value: 1, color: '#34d399' },
  ];

  const ReportCard = ({ title, description, type, date }: { title: string; description: string; type: string; date: string }) => (
    <Card hoverable>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
        <div style={{
          width: '42px', height: '42px', borderRadius: 'var(--radius-md)',
          background: 'var(--color-primary-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <FileText size={20} style={{ color: 'var(--color-primary)' }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600 }}>{title}</h3>
            <Badge variant="default" size="sm">{type}</Badge>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>{description}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} /> {date}
            </span>
            <Button variant="ghost" size="sm" icon={<Download size={12} />}>Preview</Button>
          </div>
        </div>
      </div>
    </Card>
  );

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Reports</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{DEMO_LABEL}</p>
        </div>
        <Select
          value={period}
          onChange={e => setPeriod(e.target.value)}
          options={[
            { value: 'week', label: 'This Week' },
            { value: 'month', label: 'This Month' },
            { value: 'quarter', label: 'This Quarter' },
          ]}
        />
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px', marginBottom: '32px' }}>
        {[
          { label: 'Avg Uptime', value: `${weeklyStats.uptimeAvg}%`, icon: <TrendingUp size={18} />, bg: 'var(--color-success-muted)', color: 'var(--color-success)' },
          { label: 'Issues Detected', value: weeklyStats.issuesDetected.toString(), icon: <AlertTriangle size={18} />, bg: 'var(--color-warning-muted)', color: 'var(--color-warning)' },
          { label: 'Issues Resolved', value: weeklyStats.issuesResolved.toString(), icon: <CheckCircle2 size={18} />, bg: 'var(--color-success-muted)', color: 'var(--color-success)' },
          { label: 'Avg Response', value: `${weeklyStats.avgResponseTime}ms`, icon: <Clock size={18} />, bg: 'var(--color-info-muted)', color: 'var(--color-info)' },
        ].map(s => (
          <Card key={s.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                {s.icon}
              </div>
              <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</span>
            </div>
            <span style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>{s.value}</span>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))', gap: '20px', marginBottom: '32px' }}>
        <Card>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Uptime Trend</h3>
          <div style={{ height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="reportGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => v.slice(5)} />
                <YAxis domain={[96, 100]} tick={{ fontSize: 10, fill: '#5a5a6a' }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="uptime" stroke="var(--color-primary)" fill="url(#reportGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Issues by Category</h3>
          <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={issuesByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {issuesByCategory.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--glass-border)', borderRadius: '8px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '8px' }}>
            {issuesByCategory.map(cat => (
              <div key={cat.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: cat.color }} />
                {cat.name}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Website comparison */}
      <Card style={{ marginBottom: '32px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>Website Comparison</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                {['Website', 'Status', 'Uptime', 'Response', 'Issues'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontWeight: 500, color: 'var(--color-text-tertiary)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {websites.map(site => (
                <tr key={site.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px' }}><span style={{ fontWeight: 500 }}>{site.name}</span></td>
                  <td style={{ padding: '12px' }}>
                    <Badge variant={site.status === 'healthy' ? 'success' : site.status === 'warning' ? 'warning' : 'danger'}>{site.status}</Badge>
                  </td>
                  <td style={{ padding: '12px' }}>{site.uptime}%</td>
                  <td style={{ padding: '12px' }}>{site.responseTime}ms</td>
                  <td style={{ padding: '12px', color: site.activeIssues > 0 ? 'var(--color-danger)' : undefined }}>{site.activeIssues}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Report list */}
      <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '16px' }}>Generated Reports</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <ReportCard title="Weekly Health Report" description="Summary of all monitored websites, issues detected, and resolution status for this week." type="Weekly" date="Dec 16, 2024" />
        <ReportCard title="Monthly Performance Report" description="Detailed analysis of uptime trends, response times, and issue patterns over the past month." type="Monthly" date="Dec 1, 2024" />
        <ReportCard title="Weekly Health Report" description="Summary for the previous week including 2 new issues detected and 3 resolved." type="Weekly" date="Dec 9, 2024" />
      </div>
      <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '16px', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
        Report generation and downloads will be available in a future update. These are interface previews.
      </p>
    </div>
  );
}
