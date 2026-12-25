import { useState } from 'react';
import { Brain, Shield, Activity, TrendingUp, AlertTriangle, Eye, Zap, CheckCircle, Clock, ArrowRight, RefreshCw, ChevronRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/utils';

export function AIInsights() {
  const [activeTab, setActiveTab] = useState<'overview' | 'anomalies' | 'predictions' | 'insights'>('overview');
  const { data: summary, refetch: refetchSummary } = useApi(() => api.ai.protectionSummary());
  const { data: anomaliesData, refetch: refetchAnomalies } = useApi(() => api.ai.anomalies());
  const { data: predictionsData, refetch: refetchPredictions } = useApi(() => api.ai.predictions());
  const { data: insightsData, refetch: refetchInsights } = useApi(() => api.ai.insights());
  const { data: timelineData } = useApi(() => api.ai.protectionTimeline(20));

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: <Brain size={16} /> },
    { id: 'anomalies' as const, label: 'Anomalies', icon: <Activity size={16} />, count: summary?.activeAnomalies },
    { id: 'predictions' as const, label: 'Predictions', icon: <TrendingUp size={16} />, count: summary?.activePredictions },
    { id: 'insights' as const, label: 'Insights', icon: <Eye size={16} />, count: summary?.insightsAvailable },
  ];

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(74, 124, 255, 0.2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#8b5cf6',
          }}>
            <Brain size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>AI Intelligence</h1>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              Proactive website protection powered by intelligent analysis
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: '4px', marginBottom: '24px',
        background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-lg)', padding: '4px',
        border: '1px solid var(--border-color)',
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 16px', borderRadius: 'var(--radius-md)',
              fontSize: '13px', fontWeight: 500, flex: 1, justifyContent: 'center',
              background: activeTab === tab.id ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
              color: activeTab === tab.id ? '#c4b5fd' : 'var(--color-text-secondary)',
              transition: 'all var(--transition-fast)',
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span style={{
                fontSize: '11px', fontWeight: 600, padding: '1px 7px',
                borderRadius: 'var(--radius-full)',
                background: 'rgba(139, 92, 246, 0.2)', color: '#c4b5fd',
              }}>{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <OverviewTab
          summary={summary}
          timeline={timelineData?.events}
          anomalies={anomaliesData?.anomalies}
          predictions={predictionsData?.predictions}
          insights={insightsData?.insights}
          onRefresh={() => { refetchSummary(); refetchAnomalies(); refetchInsights(); }}
        />
      )}
      {activeTab === 'anomalies' && (
        <AnomaliesTab anomalies={anomaliesData?.anomalies || []} onRefresh={refetchAnomalies} />
      )}
      {activeTab === 'predictions' && (
        <PredictionsTab predictions={predictionsData?.predictions || []} onRefetch={refetchPredictions} />
      )}
      {activeTab === 'insights' && (
        <InsightsTab insights={insightsData?.insights || []} onRefresh={refetchInsights} />
      )}
    </div>
  );
}

function OverviewTab({ summary, timeline, anomalies, predictions, insights, onRefresh }: any) {
  const protectionScore = summary?.protectionScore ?? 100;
  const scoreColor = protectionScore >= 80 ? 'var(--color-success)' : protectionScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';

  return (
    <div>
      {/* Protection Score & Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <Card style={{ padding: '24px', background: `linear-gradient(135deg, ${scoreColor}10, transparent)`, borderColor: `${scoreColor}30` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              border: `3px solid ${scoreColor}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '22px', fontWeight: 800, color: scoreColor,
            }}>
              {protectionScore}
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Protection Score</div>
              <div style={{ fontSize: '15px', fontWeight: 600 }}>
                {protectionScore >= 80 ? 'Excellent' : protectionScore >= 50 ? 'Needs Attention' : 'At Risk'}
              </div>
            </div>
          </div>
        </Card>

        <StatCard icon={<Activity size={18} />} label="Active Anomalies" value={summary?.activeAnomalies ?? 0} color="#f87171" />
        <StatCard icon={<TrendingUp size={18} />} label="Predictions" value={summary?.activePredictions ?? 0} color="#fbbf24" />
        <StatCard icon={<Zap size={18} />} label="Automations Active" value={summary?.automationRules ?? 0} color="#8b5cf6" />
        <StatCard icon={<Shield size={18} />} label="Threats Blocked (7d)" value={summary?.threatsBlocked ?? 0} color="var(--color-success)" />
        <StatCard icon={<Eye size={18} />} label="New Insights" value={summary?.insightsAvailable ?? 0} color="#60a5fa" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Recent anomalies */}
        <Card style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Recent Anomalies</h3>
            <Button variant="ghost" size="sm" onClick={onRefresh}><RefreshCw size={14} /></Button>
          </div>
          {(!anomalies || anomalies.length === 0) ? (
            <EmptyState icon={<Activity size={24} />} text="No anomalies detected" subtext="Your websites are behaving normally" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {anomalies.slice(0, 5).map((a: any) => (
                <div key={a.id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                  background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                }}>
                  <SeverityDot severity={a.severity} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.description || a.anomaly_type}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{a.website_name}</div>
                  </div>
                  <Badge variant={a.status === 'active' ? 'danger' : 'default'}>{a.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Predictions */}
        <Card style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Active Predictions</h3>
          </div>
          {(!predictions || predictions.filter((p: any) => p.status === 'active').length === 0) ? (
            <EmptyState icon={<TrendingUp size={24} />} text="No active predictions" subtext="AI has not identified upcoming issues" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {predictions.filter((p: any) => p.status === 'active').slice(0, 5).map((p: any) => (
                <div key={p.id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                  background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                }}>
                  <SeverityDot severity={p.severity} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                      Confidence: {Math.round((p.confidence || 0) * 100)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Protection Timeline */}
      <Card style={{ padding: '24px', marginTop: '24px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Protection Timeline</h3>
        {(!timeline || timeline.length === 0) ? (
          <EmptyState icon={<Clock size={24} />} text="No protection events yet" subtext="Events will appear as AI analyzes your websites" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
            {timeline.slice(0, 10).map((e: any, i: number) => (
              <div key={e.id} style={{
                display: 'flex', gap: '16px', padding: '12px 0',
                borderBottom: i < timeline.length - 1 ? '1px solid var(--border-color)' : 'none',
              }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
                  background: eventTypeColor(e.eventType) + '20',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: eventTypeColor(e.eventType),
                }}>
                  {eventTypeIcon(e.eventType)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500 }}>{e.title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{e.description}</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                    {formatDateTime(e.createdAt)}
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

function AnomaliesTab({ anomalies, onRefresh }: { anomalies: any[]; onRefresh: () => void }) {
  const handleUpdateStatus = async (id: string, status: string) => {
    await api.ai.updateAnomalyStatus(id, status);
    onRefresh();
  };

  const active = anomalies.filter(a => a.status === 'active');
  const resolved = anomalies.filter(a => a.status !== 'active');

  return (
    <div>
      <Card style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Active Anomalies ({active.length})</h3>
          <Button variant="ghost" size="sm" onClick={onRefresh}><RefreshCw size={14} /></Button>
        </div>
        {active.length === 0 ? (
          <EmptyState icon={<CheckCircle size={28} />} text="No active anomalies" subtext="All systems operating within normal parameters" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {active.map(a => (
              <AnomalyCard key={a.id} anomaly={a} onUpdateStatus={handleUpdateStatus} />
            ))}
          </div>
        )}
      </Card>

      {resolved.length > 0 && (
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Resolved ({resolved.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {resolved.slice(0, 10).map(a => (
              <div key={a.id} style={{
                display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)',
                opacity: 0.6,
              }}>
                <SeverityDot severity={a.severity} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px' }}>{a.description || a.anomaly_type}</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{a.website_name}</div>
                </div>
                <Badge variant="success">{a.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function AnomalyCard({ anomaly, onUpdateStatus }: { anomaly: any; onUpdateStatus: (id: string, status: string) => void }) {
  return (
    <Card style={{
      padding: '16px',
      borderColor: severityColor(anomaly.severity) + '30',
      background: severityColor(anomaly.severity) + '08',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <SeverityDot severity={anomaly.severity} size={10} />
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '14px', fontWeight: 600 }}>{anomaly.website_name}</span>
            <Badge variant={anomaly.severity === 'critical' ? 'danger' : anomaly.severity === 'high' ? 'warning' : 'default'}>
              {anomaly.severity}
            </Badge>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
            {anomaly.description}
          </p>
          {anomaly.metric_value && anomaly.baseline_value && (
            <div style={{ display: 'flex', gap: '16px', marginBottom: '10px' }}>
              <MetricChip label="Current" value={formatMetric(anomaly.metric_value)} />
              <MetricChip label="Baseline" value={formatMetric(anomaly.baseline_value)} />
              {anomaly.deviation_factor && <MetricChip label="Deviation" value={`${anomaly.deviation_factor}x`} />}
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="outline" size="sm" onClick={() => onUpdateStatus(anomaly.id, 'acknowledged')}>Acknowledge</Button>
            <Button variant="outline" size="sm" onClick={() => onUpdateStatus(anomaly.id, 'false_positive')}>False Positive</Button>
            <Button variant="outline" size="sm" onClick={() => onUpdateStatus(anomaly.id, 'resolved')}>Resolve</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function PredictionsTab({ predictions, onRefetch }: { predictions: any[]; onRefetch: () => void }) {
  const active = predictions.filter(p => p.status === 'active');
  const others = predictions.filter(p => p.status !== 'active');

  return (
    <div>
      <Card style={{ padding: '24px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
          Active Predictions ({active.length})
        </h3>
        {active.length === 0 ? (
          <EmptyState icon={<TrendingUp size={28} />} text="No active predictions" subtext="AI has not identified upcoming concerns" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {active.map(p => (
              <PredictionCard key={p.id} prediction={p} onRefetch={onRefetch} />
            ))}
          </div>
        )}
      </Card>

      {others.length > 0 && (
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Past Predictions ({others.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {others.slice(0, 10).map(p => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', opacity: 0.6,
              }}>
                <SeverityDot severity={p.severity} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px' }}>{p.title}</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{p.website_name}</div>
                </div>
                <Badge>{p.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function PredictionCard({ prediction, onRefetch }: { prediction: any; onRefetch: () => void }) {
  const handleAcknowledge = async () => {
    await api.ai.updatePredictionStatus(prediction.id, 'acknowledged');
    onRefetch();
  };

  return (
    <Card style={{
      padding: '16px',
      borderColor: severityColor(prediction.severity) + '30',
      background: severityColor(prediction.severity) + '08',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
          background: severityColor(prediction.severity) + '20',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: severityColor(prediction.severity),
        }}>
          <TrendingUp size={18} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '14px', fontWeight: 600 }}>{prediction.title}</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
            {prediction.description}
          </p>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '8px' }}>
            <MetricChip label="Confidence" value={`${Math.round((prediction.confidence || 0) * 100)}%`} />
            {prediction.predicted_at && (
              <MetricChip label="Expected" value={formatDate(prediction.predicted_at)} />
            )}
          </div>
          {prediction.recommendation && (
            <div style={{
              padding: '10px 12px', borderRadius: 'var(--radius-md)',
              background: 'rgba(96, 165, 250, 0.08)', border: '1px solid rgba(96, 165, 250, 0.2)',
              fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '10px',
            }}>
              <strong style={{ color: '#60a5fa' }}>Recommendation:</strong> {prediction.recommendation}
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleAcknowledge}>Acknowledge</Button>
        </div>
      </div>
    </Card>
  );
}

function InsightsTab({ insights, onRefresh }: { insights: any[]; onRefresh: () => void }) {
  const handleDismiss = async (id: string) => {
    await api.ai.updateInsightStatus(id, 'dismissed');
    onRefresh();
  };

  const handleView = async (id: string) => {
    await api.ai.updateInsightStatus(id, 'viewed');
  };

  return (
    <div>
      <Card style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600 }}>AI Insights</h3>
          <Button variant="ghost" size="sm" onClick={onRefresh}><RefreshCw size={14} /></Button>
        </div>
        {insights.length === 0 ? (
          <EmptyState icon={<Eye size={28} />} text="No insights available" subtext="AI will generate insights as it learns your website patterns" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {insights.map(insight => (
              <Card key={insight.id} style={{ padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: 'var(--radius-md)', flexShrink: 0,
                    background: insightPriorityColor(insight.priority) + '20',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: insightPriorityColor(insight.priority),
                  }}>
                    {insightTypeIcon(insight.insight_type)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>{insight.title}</span>
                      {insight.status === 'new' && <Badge variant="primary">New</Badge>}
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '10px', lineHeight: 1.6 }}>
                      {insight.body}
                    </p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {insight.status === 'new' && (
                        <Button variant="outline" size="sm" onClick={() => handleView(insight.id)}>Mark Viewed</Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleDismiss(insight.id)}>Dismiss</Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// Shared components
function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <Card style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
        <span style={{ color }}>{icon}</span>
        <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.03em', color }}>{value}</div>
    </Card>
  );
}

function SeverityDot({ severity, size = 8 }: { severity: string; size?: number }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: severityColor(severity),
      boxShadow: `0 0 ${size}px ${severityColor(severity)}60`,
    }} />
  );
}

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ fontSize: '12px' }}>
      <span style={{ color: 'var(--color-text-tertiary)' }}>{label}: </span>
      <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>{value}</span>
    </div>
  );
}

function EmptyState({ icon, text, subtext }: { icon: React.ReactNode; text: string; subtext: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-tertiary)' }}>
      <div style={{ marginBottom: '12px', opacity: 0.5 }}>{icon}</div>
      <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: '4px' }}>{text}</div>
      <div style={{ fontSize: '13px' }}>{subtext}</div>
    </div>
  );
}

function severityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#ef4444';
    case 'high': return '#f97316';
    case 'medium': return '#eab308';
    case 'low': return '#3b82f6';
    default: return '#6b7280';
  }
}

function insightPriorityColor(priority: string): string {
  switch (priority) {
    case 'urgent': return '#ef4444';
    case 'high': return '#f97316';
    case 'medium': return '#3b82f6';
    case 'low': return '#22c55e';
    default: return '#6b7280';
  }
}

function insightTypeIcon(type: string) {
  switch (type) {
    case 'performance_trend': return <TrendingUp size={16} />;
    case 'reliability_summary': return <Shield size={16} />;
    case 'security_recommendation': return <AlertTriangle size={16} />;
    case 'optimization_suggestion': return <Zap size={16} />;
    default: return <Eye size={16} />;
  }
}

function eventTypeColor(type: string): string {
  switch (type) {
    case 'threat_blocked': return '#ef4444';
    case 'anomaly_detected': return '#f97316';
    case 'auto_remediation': return '#8b5cf6';
    case 'prediction_alert': return '#eab308';
    case 'content_change': return '#3b82f6';
    case 'ssl_renewal_reminder': return '#22c55e';
    case 'performance_optimization': return '#06b6d4';
    default: return '#6b7280';
  }
}

function eventTypeIcon(type: string) {
  switch (type) {
    case 'threat_blocked': return <Shield size={16} />;
    case 'anomaly_detected': return <Activity size={16} />;
    case 'auto_remediation': return <Zap size={16} />;
    case 'prediction_alert': return <TrendingUp size={16} />;
    case 'content_change': return <Eye size={16} />;
    default: return <Clock size={16} />;
  }
}

function formatMetric(value: number): string {
  if (value > 1000) return `${(value / 1000).toFixed(1)}s`;
  if (value < 1) return `${Math.round(value * 100)}%`;
  return `${Math.round(value)}ms`;
}
