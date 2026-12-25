import { useState } from 'react';
import { Shield, Activity, Lock, Globe, AlertTriangle, CheckCircle, TrendingUp, Eye, Clock, BarChart3, Zap } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/utils';

export function Protection() {
  const { data: summary } = useApi(() => api.ai.protectionSummary());
  const { data: anomalies } = useApi(() => api.ai.anomalies('active'));
  const { data: predictions } = useApi(() => api.ai.predictions());
  const { data: timeline } = useApi(() => api.ai.protectionTimeline(30));
  const { data: websites } = useApi(() => api.websites.list());

  const protectionScore = summary?.protectionScore ?? 100;
  const scoreColor = protectionScore >= 80 ? 'var(--color-success)' : protectionScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';

  const activePredictions = predictions?.predictions?.filter((p: any) => p.status === 'active') || [];
  const activeAnomalies = anomalies?.anomalies || [];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(74, 124, 255, 0.2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22c55e',
        }}>
          <Shield size={22} />
        </div>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>Protection Center</h1>
          <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
            Real-time website security and proactive threat defense
          </p>
        </div>
      </div>

      {/* Protection Score Hero */}
      <Card style={{
        padding: '32px', marginBottom: '24px',
        background: `linear-gradient(135deg, ${scoreColor}08, transparent)`,
        borderColor: `${scoreColor}25`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '32px', flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '100px', height: '100px', borderRadius: '50%',
              border: `4px solid ${scoreColor}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column',
              background: `${scoreColor}10`,
            }}>
              <div style={{ fontSize: '32px', fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{protectionScore}</div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>/ 100</div>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: scoreColor, marginTop: '8px' }}>
              {protectionScore >= 80 ? 'PROTECTED' : protectionScore >= 50 ? 'ATTENTION NEEDED' : 'AT RISK'}
            </div>
          </div>

          <div style={{ flex: 1, minWidth: '250px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>Protection Status</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              <StatusItem icon={<Activity size={14} />} label="Anomalies" value={summary?.activeAnomalies ?? 0} good={!summary?.activeAnomalies} />
              <StatusItem icon={<TrendingUp size={14} />} label="Predictions" value={summary?.activePredictions ?? 0} good={!summary?.activePredictions} />
              <StatusItem icon={<Zap size={14} />} label="Auto Rules" value={summary?.automationRules ?? 0} good={(summary?.automationRules ?? 0) > 0} />
              <StatusItem icon={<Shield size={14} />} label="Blocked (7d)" value={summary?.threatsBlocked ?? 0} good={(summary?.threatsBlocked ?? 0) > 0} />
            </div>
          </div>
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Website Health Scores */}
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={16} style={{ color: '#8b5cf6' }} /> Website Health
          </h3>
          {(!websites?.websites || websites.websites.length === 0) ? (
            <EmptyState text="No websites configured" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {websites.websites.slice(0, 6).map((w: any) => (
                <WebsiteHealthRow key={w.id} website={w} />
              ))}
            </div>
          )}
        </Card>

        {/* Active Threats */}
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} style={{ color: '#f97316' }} /> Active Threats & Warnings
          </h3>
          {activeAnomalies.length === 0 && activePredictions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-tertiary)' }}>
              <CheckCircle size={32} style={{ color: 'var(--color-success)', marginBottom: '8px' }} />
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--color-text-secondary)' }}>All Clear</div>
              <div style={{ fontSize: '13px' }}>No active threats or warnings</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeAnomalies.slice(0, 3).map((a: any) => (
                <ThreatItem key={a.id} type="anomaly" severity={a.severity} title={a.description || a.anomaly_type} subtitle={a.website_name} />
              ))}
              {activePredictions.slice(0, 3).map((p: any) => (
                <ThreatItem key={p.id} type="prediction" severity={p.severity} title={p.title} subtitle={`${Math.round((p.confidence || 0) * 100)}% confidence`} />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Protection Activity Timeline */}
      <Card style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={16} style={{ color: 'var(--color-text-secondary)' }} /> Protection Activity
        </h3>
        {(!timeline?.events || timeline.events.length === 0) ? (
          <EmptyState text="No protection activity yet" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {timeline.events.slice(0, 15).map((event: any, i: number) => (
              <div key={event.id} style={{
                display: 'flex', gap: '16px', padding: '12px 0',
                borderBottom: i < Math.min(timeline.events.length, 15) - 1 ? '1px solid var(--border-color)' : 'none',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <div style={{
                    width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                    background: eventColor(event.severity) + '20',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: eventColor(event.severity),
                  }}>
                    {eventIcon(event.eventType)}
                  </div>
                  {i < Math.min(timeline.events.length, 15) - 1 && (
                    <div style={{ width: '2px', flex: 1, background: 'var(--border-color)', minHeight: '12px' }} />
                  )}
                </div>
                <div style={{ flex: 1, paddingBottom: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 500 }}>{event.title}</span>
                    <Badge variant={event.severity === 'critical' ? 'danger' : event.severity === 'high' ? 'warning' : 'default'}>
                      {event.severity}
                    </Badge>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
                    {event.description}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                    {formatDateTime(event.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function StatusItem({ icon, label, value, good }: { icon: React.ReactNode; label: string; value: number; good: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px',
      background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)',
    }}>
      <span style={{ color: good ? 'var(--color-success)' : 'var(--color-warning)' }}>{icon}</span>
      <div>
        <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{label}</div>
        <div style={{ fontSize: '15px', fontWeight: 700 }}>{value}</div>
      </div>
    </div>
  );
}

function WebsiteHealthRow({ website }: { website: any }) {
  const { data: score } = useApi(() => api.ai.healthScore(website.id), [website.id]);

  const overall = score?.overall ?? 0;
  const color = overall >= 80 ? 'var(--color-success)' : overall >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 12px',
      background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border-color)',
    }}>
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%',
        border: `2px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '11px', fontWeight: 700, color,
      }}>
        {overall}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '13px', fontWeight: 500 }}>{website.name}</div>
        <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{website.url}</div>
      </div>
      <HealthBar label="Avail" value={score?.availability ?? 0} />
      <HealthBar label="Perf" value={score?.performance ?? 0} />
      <HealthBar label="Sec" value={score?.security ?? 0} />
    </div>
  );
}

function HealthBar({ label, value }: { label: string; value: number }) {
  const color = value >= 80 ? 'var(--color-success)' : value >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
  return (
    <div style={{ width: '48px', textAlign: 'center' }}>
      <div style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginBottom: '2px' }}>{label}</div>
      <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${value}%`, background: color, borderRadius: '2px' }} />
      </div>
    </div>
  );
}

function ThreatItem({ type, severity, title, subtitle }: { type: string; severity: string; title: string; subtitle: string }) {
  const color = severity === 'critical' ? '#ef4444' : severity === 'high' ? '#f97316' : severity === 'medium' ? '#eab308' : '#3b82f6';
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
      background: color + '08', borderRadius: 'var(--radius-md)', border: `1px solid ${color}20`,
    }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, flexShrink: 0, boxShadow: `0 0 8px ${color}60` }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
        <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{subtitle}</div>
      </div>
      <Badge variant={type === 'anomaly' ? 'danger' : 'warning'}>{type}</Badge>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-tertiary)' }}>
      <Shield size={28} style={{ marginBottom: '8px', opacity: 0.5 }} />
      <div style={{ fontSize: '14px' }}>{text}</div>
    </div>
  );
}

function eventColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#ef4444';
    case 'high': return '#f97316';
    case 'medium': return '#eab308';
    case 'low': return '#22c55e';
    default: return '#6b7280';
  }
}

function eventIcon(type: string) {
  switch (type) {
    case 'threat_blocked': return <Shield size={14} />;
    case 'anomaly_detected': return <Activity size={14} />;
    case 'auto_remediation': return <Zap size={14} />;
    case 'prediction_alert': return <TrendingUp size={14} />;
    case 'content_change': return <Eye size={14} />;
    default: return <Clock size={14} />;
  }
}
