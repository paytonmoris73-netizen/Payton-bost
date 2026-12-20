import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowUpRight, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { StatusDot } from '../ui/StatusDot';
import { SearchInput } from '../ui/SearchInput';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { websites as mockWebsites, DEMO_LABEL } from '../../data/mockData';
import { formatRelativeTime } from '../../lib/utils';
import { useData, useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';

function normalizeWebsite(w: any, fromApi: boolean) {
  if (!fromApi) return w;
  const healthMap: Record<string, string> = { healthy: 'healthy', degraded: 'warning', down: 'critical', unknown: 'offline' };
  return {
    id: w.id,
    name: w.name,
    url: w.url,
    status: healthMap[w.health] || 'offline',
    uptime: w.uptime_percent ?? '--',
    responseTime: w.avg_response_time ?? '--',
    activeIssues: w.active_issues ?? 0,
    lastChecked: w.last_checked_at || null,
    monitoringEnabled: w.monitoring_enabled === 1 || w.monitoring_enabled === true,
  };
}

export function Websites() {
  const navigate = useNavigate();
  const { backendAvailable } = useData();
  const { data: apiData, loading: apiLoading, refetch } = useApi(() => api.websites.list(), []);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSite, setNewSite] = useState({ url: '', name: '', category: '', pages: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  const rawWebsites = backendAvailable && apiData
    ? (apiData as any).websites.map((w: any) => normalizeWebsite(w, true))
    : mockWebsites;
  const isDemo = !backendAvailable;

  const filtered = rawWebsites
    .filter((w: any) => {
      if (search && !w.name.toLowerCase().includes(search.toLowerCase()) && !w.url.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      return true;
    })
    .sort((a: any, b: any) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'status') {
        const order: Record<string, number> = { critical: 0, warning: 1, healthy: 2, offline: 3 };
        return (order[a.status] ?? 4) - (order[b.status] ?? 4);
      }
      if (sortBy === 'issues') return (b.activeIssues || 0) - (a.activeIssues || 0);
      return 0;
    });

  const handleAdd = async () => {
    const errors: Record<string, string> = {};
    if (!newSite.url) errors.url = 'URL is required';
    else if (!newSite.url.includes('.')) errors.url = 'Enter a valid URL';
    if (!newSite.name) errors.name = 'Name is required';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (backendAvailable) {
      setAddLoading(true);
      setAddError('');
      try {
        let urlVal = newSite.url.trim();
        if (!urlVal.startsWith('http')) urlVal = 'https://' + urlVal;
        const pages = newSite.pages.split(',').map(p => p.trim()).filter(Boolean).map(p => ({
          url: p.startsWith('/') ? p : '/' + p,
          name: p.replace(/^\//, '') || 'Page',
        }));
        await api.websites.create({ name: newSite.name, url: urlVal, pages: pages.length > 0 ? pages : undefined });
        setShowAddModal(false);
        setNewSite({ url: '', name: '', category: '', pages: '' });
        refetch();
      } catch (e: any) {
        setAddError(e.message || 'Failed to add website');
      } finally {
        setAddLoading(false);
      }
    } else {
      setShowAddModal(false);
      setNewSite({ url: '', name: '', category: '', pages: '' });
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Websites</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
            {rawWebsites.length} monitored{isDemo ? ` \u00b7 ${DEMO_LABEL}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {backendAvailable && (
            <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={refetch}>Refresh</Button>
          )}
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setShowAddModal(true)}>
            Add Website
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search websites..." />
        <Select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Status' },
            { value: 'healthy', label: 'Healthy' },
            { value: 'warning', label: 'Warning' },
            { value: 'critical', label: 'Critical' },
            { value: 'offline', label: 'Offline' },
          ]}
        />
        <Select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          options={[
            { value: 'name', label: 'Sort by Name' },
            { value: 'status', label: 'Sort by Status' },
            { value: 'issues', label: 'Sort by Issues' },
          ]}
        />
      </div>

      {/* Loading */}
      {apiLoading && backendAvailable && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
          <p>Loading websites...</p>
        </div>
      )}

      {/* Website cards */}
      {(!apiLoading || !backendAvailable) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
          {filtered.map((site: any) => (
            <Card
              key={site.id}
              hoverable
              onClick={() => navigate(`/app/websites/${site.id}`)}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <StatusDot status={site.status} size={10} pulse={site.status === 'critical'} />
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.01em' }}>{site.name}</h3>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '1px' }}>{site.url}</p>
                  </div>
                </div>
                <Badge variant={site.status === 'healthy' ? 'success' : site.status === 'warning' ? 'warning' : site.status === 'critical' ? 'danger' : 'muted'}>
                  {site.status}
                </Badge>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Uptime</p>
                  <p style={{ fontSize: '14px', fontWeight: 600 }}>{site.uptime === '--' ? '--' : `${site.uptime}%`}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Response</p>
                  <p style={{ fontSize: '14px', fontWeight: 600 }}>{site.responseTime === '--' ? '--' : `${site.responseTime}ms`}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>Issues</p>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: site.activeIssues > 0 ? 'var(--color-danger)' : undefined }}>{site.activeIssues}</p>
                </div>
              </div>

              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                  {site.lastChecked ? `Checked ${formatRelativeTime(site.lastChecked)}` : 'Not checked yet'}
                </span>
                <ArrowUpRight size={14} style={{ color: 'var(--color-text-tertiary)' }} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {filtered.length === 0 && !apiLoading && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--color-text-tertiary)' }}>
          <p style={{ fontSize: '15px', marginBottom: '8px' }}>
            {rawWebsites.length === 0 && backendAvailable ? 'No websites yet' : 'No websites found'}
          </p>
          <p style={{ fontSize: '13px' }}>
            {rawWebsites.length === 0 && backendAvailable
              ? 'Add your first website to start monitoring.'
              : 'Try adjusting your search or filters.'}
          </p>
        </div>
      )}

      {/* Add Website Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); setAddError(''); }} title="Add Website">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <Input
            label="Website URL"
            placeholder="https://example.com"
            value={newSite.url}
            onChange={e => setNewSite(s => ({ ...s, url: e.target.value }))}
            error={formErrors.url}
          />
          <Input
            label="Website Name"
            placeholder="My Business"
            value={newSite.name}
            onChange={e => setNewSite(s => ({ ...s, name: e.target.value }))}
            error={formErrors.name}
          />
          <Select
            label="Business Category"
            value={newSite.category}
            onChange={e => setNewSite(s => ({ ...s, category: e.target.value }))}
            options={[
              { value: '', label: 'Select a category' },
              { value: 'restaurant', label: 'Restaurant' },
              { value: 'healthcare', label: 'Healthcare' },
              { value: 'retail', label: 'Retail' },
              { value: 'services', label: 'Professional Services' },
              { value: 'real-estate', label: 'Real Estate' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <Input
            label="Important Pages to Monitor"
            placeholder="/contact, /book, /quote"
            value={newSite.pages}
            onChange={e => setNewSite(s => ({ ...s, pages: e.target.value }))}
            helperText="Comma-separated paths. We'll monitor these pages for issues."
          />
          {addError && (
            <p style={{ fontSize: '13px', color: 'var(--color-danger)', padding: '12px', background: 'rgba(255,59,48,0.06)', borderRadius: 'var(--radius-md)' }}>
              {addError}
            </p>
          )}
          {!backendAvailable && (
            <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)' }}>
              Backend not connected. This is a frontend demonstration only.
            </p>
          )}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <Button variant="ghost" onClick={() => { setShowAddModal(false); setAddError(''); }}>Cancel</Button>
            <Button variant="primary" onClick={handleAdd} loading={addLoading} disabled={addLoading}>
              Add Website
            </Button>
          </div>
        </div>
      </Modal>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
