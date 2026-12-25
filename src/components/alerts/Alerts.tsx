import { useState } from 'react';
import { BellOff, CheckCheck, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Tabs } from '../ui/Tabs';
import { alerts as mockAlerts, DEMO_LABEL } from '../../data/mockData';
import { formatRelativeTime } from '../../lib/utils';
import { useData, useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { InlineError } from '../ui/InlineError';

function normalizeAlert(a: any, fromApi: boolean) {
  if (!fromApi) return a;
  return {
    id: a.id,
    title: a.title || `${a.alert_type} alert`,
    message: a.message || a.description || '',
    severity: a.alert_type || 'info',
    read: a.read === 1 || a.read === true,
    websiteName: a.website_name || 'Unknown',
    timestamp: a.created_at,
  };
}

export function Alerts() {
  const { backendAvailable } = useData();
  const [filter, setFilter] = useState('all');
  const [localReadSet, setLocalReadSet] = useState<Set<string>>(new Set());

  const { data: apiData, loading: apiLoading, refetch } = useApi(
    () => api.alerts.list({ unreadOnly: filter === 'unread' }),
    [filter]
  );

  const [demoAlertList, setDemoAlertList] = useState(mockAlerts);

  const alertList = backendAvailable && apiData
    ? (apiData as any).alerts.map((a: any) => normalizeAlert(a, true))
    : demoAlertList;
  const isDemo = !backendAvailable;
  const [actionError, setActionError] = useState('');

  const unreadCount = backendAvailable && apiData
    ? (apiData as any).unreadCount
    : demoAlertList.filter(a => !a.read).length;

  const markAllRead = async () => {
    if (backendAvailable) {
      setActionError('');
      try { await api.alerts.markAllRead(); refetch(); }
      catch (e: any) { setActionError(e?.message || 'Alerts could not be marked as read.'); }
    } else {
      setDemoAlertList(prev => prev.map(a => ({ ...a, read: true })));
    }
  };

  const toggleRead = async (id: string) => {
    if (backendAvailable) {
      try {
        await api.alerts.markRead(id);
        setLocalReadSet(prev => new Set(prev).add(id));
        refetch();
      } catch (e: any) { setActionError(e?.message || 'The alert could not be marked as read.'); }
    } else {
      setDemoAlertList(prev => prev.map(a => a.id === id ? { ...a, read: !a.read } : a));
    }
  };

  const isRead = (a: any) => a.read || localReadSet.has(a.id);

  const criticalAlerts = alertList.filter((a: any) => a.severity === 'critical');
  const warningAlerts = alertList.filter((a: any) => a.severity === 'warning');
  const resolvedAlerts = alertList.filter((a: any) => a.severity === 'resolved');

  const AlertItem = ({ alert }: { alert: any }) => {
    const read = isRead(alert);
    return (
      <div
        style={{
          display: 'flex', alignItems: 'flex-start', gap: '14px',
          padding: '16px', borderRadius: 'var(--radius-md)',
          background: !read ? 'rgba(74,124,255,0.03)' : 'transparent',
          cursor: 'pointer', transition: 'background var(--transition-fast)',
        }}
        onClick={() => toggleRead(alert.id)}
      >
        {!read && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-primary)', flexShrink: 0, marginTop: '5px' }} />}
        {read && <div style={{ width: '8px', flexShrink: 0 }} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: read ? 400 : 500 }}>{alert.title}</h3>
            <Badge variant={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warning' : alert.severity === 'resolved' ? 'success' : 'info'} size="sm">
              {alert.severity}
            </Badge>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '4px' }}>{alert.message}</p>
          <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>{alert.websiteName} &middot; {formatRelativeTime(alert.timestamp)}</p>
        </div>
      </div>
    );
  };

  return (
    <div>
      <InlineError message={actionError} onDismiss={() => setActionError('')} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Alerts</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
            {unreadCount} unread{isDemo ? ` \u00b7 ${DEMO_LABEL}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Alerts' },
              { value: 'unread', label: 'Unread Only' },
            ]}
          />
          {backendAvailable && (
            <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={refetch}>Refresh</Button>
          )}
          <Button variant="ghost" size="sm" icon={<CheckCheck size={14} />} onClick={markAllRead}>
            Mark all read
          </Button>
        </div>
      </div>

      {/* Loading */}
      {apiLoading && backendAvailable && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
          <p>Loading alerts...</p>
        </div>
      )}

      {(!apiLoading || !backendAvailable) && (
        <Tabs tabs={[
          {
            id: 'all',
            label: 'All',
            count: alertList.length,
            content: (
              <Card padding="sm">
                {alertList.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {alertList.map((alert: any) => (
                      <AlertItem key={alert.id} alert={alert} />
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>
                    <BellOff size={28} style={{ marginBottom: '8px', opacity: 0.3 }} />
                    <p>{backendAvailable ? 'No alerts yet. Issues will generate alerts when detected.' : 'No alerts to show'}</p>
                  </div>
                )}
              </Card>
            ),
          },
          {
            id: 'critical',
            label: 'Critical',
            count: criticalAlerts.length,
            content: (
              <Card padding="sm">
                {criticalAlerts.map((a: any) => <AlertItem key={a.id} alert={a} />)}
                {criticalAlerts.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>No critical alerts</div>}
              </Card>
            ),
          },
          {
            id: 'warnings',
            label: 'Warnings',
            count: warningAlerts.length,
            content: (
              <Card padding="sm">
                {warningAlerts.map((a: any) => <AlertItem key={a.id} alert={a} />)}
                {warningAlerts.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>No warnings</div>}
              </Card>
            ),
          },
          {
            id: 'resolved',
            label: 'Resolved',
            count: resolvedAlerts.length,
            content: (
              <Card padding="sm">
                {resolvedAlerts.map((a: any) => <AlertItem key={a.id} alert={a} />)}
                {resolvedAlerts.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-tertiary)' }}>No resolved alerts</div>}
              </Card>
            ),
          },
        ]} />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
