import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, Globe, AlertTriangle, FileText, Plus, ArrowUpRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { StatusDot } from '../ui/StatusDot';
import { SearchInput } from '../ui/SearchInput';
import { agencyClients, DEMO_LABEL } from '../../data/mockData';
import { formatDate } from '../../lib/utils';

export function Agency() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const totalWebsites = agencyClients.reduce((sum, c) => sum + c.websites, 0);
  const totalHealthy = agencyClients.reduce((sum, c) => sum + c.healthyWebsites, 0);
  const totalIssues = agencyClients.reduce((sum, c) => sum + c.activeIssues, 0);

  const filtered = agencyClients.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Agency Dashboard</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>Manage all your client websites &middot; {DEMO_LABEL}</p>
        </div>
        <Button variant="primary" icon={<Plus size={16} />}>Add Client</Button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px', marginBottom: '32px' }}>
        {[
          { label: 'Total Clients', value: agencyClients.length, icon: <Users size={18} />, bg: 'var(--color-primary-muted)', color: 'var(--color-primary)' },
          { label: 'Total Websites', value: totalWebsites, icon: <Globe size={18} />, bg: 'var(--color-info-muted)', color: 'var(--color-info)' },
          { label: 'Healthy', value: totalHealthy, icon: <Building2 size={18} />, bg: 'var(--color-success-muted)', color: 'var(--color-success)' },
          { label: 'Active Issues', value: totalIssues, icon: <AlertTriangle size={18} />, bg: 'var(--color-danger-muted)', color: 'var(--color-danger)' },
        ].map(s => (
          <Card key={s.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                {s.icon}
              </div>
            </div>
            <span style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em', display: 'block' }}>{s.value}</span>
            <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>{s.label}</span>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: '20px' }}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search clients..." />
      </div>

      {/* Client cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: '16px' }}>
        {filtered.map(client => {
          const healthPct = client.websites > 0 ? Math.round((client.healthyWebsites / client.websites) * 100) : 100;
          return (
            <Card key={client.id} hoverable>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: '2px' }}>{client.name}</h3>
                  <Badge variant="default" size="sm">{client.plan}</Badge>
                </div>
                <StatusDot
                  status={client.activeIssues === 0 ? 'healthy' : client.activeIssues <= 2 ? 'warning' : 'critical'}
                  size={10}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Websites</p>
                  <p style={{ fontSize: '16px', fontWeight: 600 }}>{client.websites}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Health</p>
                  <p style={{ fontSize: '16px', fontWeight: 600, color: healthPct === 100 ? 'var(--color-success)' : healthPct >= 80 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{healthPct}%</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Issues</p>
                  <p style={{ fontSize: '16px', fontWeight: 600, color: client.activeIssues > 0 ? 'var(--color-danger)' : undefined }}>{client.activeIssues}</p>
                </div>
              </div>

              {/* Health bar */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', background: healthPct === 100 ? 'var(--color-success)' : healthPct >= 80 ? 'var(--color-warning)' : 'var(--color-danger)', width: `${healthPct}%`, borderRadius: '2px', transition: 'width var(--transition-normal)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '14px', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>Last report: {formatDate(client.lastReport)}</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <Button variant="ghost" size="sm" icon={<FileText size={12} />}>Report</Button>
                  <Button variant="ghost" size="sm" icon={<ArrowUpRight size={12} />}>View</Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--color-text-tertiary)' }}>
          No clients found
        </div>
      )}
    </div>
  );
}
