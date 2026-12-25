import { useState } from 'react';
import { Zap, Plus, Trash2, Play, Pause, Clock, ChevronDown, ChevronUp, Settings, CheckCircle, XCircle, History } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { useApi } from '../../lib/DataContext';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/utils';

const TRIGGER_TYPES = [
  { value: 'issue_detected', label: 'Issue Detected' },
  { value: 'anomaly_detected', label: 'Anomaly Detected' },
  { value: 'prediction_created', label: 'Prediction Created' },
  { value: 'threshold_crossed', label: 'Threshold Crossed' },
  { value: 'recovery_detected', label: 'Recovery Detected' },
];

const ACTION_TYPES = [
  { value: 'create_alert', label: 'Create Alert' },
  { value: 'escalate_severity', label: 'Escalate Severity' },
  { value: 'pause_monitoring', label: 'Pause Monitoring' },
  { value: 'resume_monitoring', label: 'Resume Monitoring' },
  { value: 'mark_investigating', label: 'Mark Investigating' },
  { value: 'log_event', label: 'Log Event' },
  { value: 'run_check', label: 'Run Immediate Check' },
];

export function Automation() {
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState<'rules' | 'history'>('rules');
  const { data: rulesData, refetch } = useApi(() => api.automation.rules());
  const { data: execData, refetch: refetchExec } = useApi(() => api.automation.executions(50));

  const handleToggle = async (id: string) => {
    await api.automation.toggleRule(id);
    refetch();
  };

  const handleDelete = async (id: string) => {
    await api.automation.deleteRule(id);
    refetch();
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(236, 72, 153, 0.2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6',
          }}>
            <Zap size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>Automation</h1>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              Configure automated responses to website events
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Rule
        </Button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px' }}>
        <TabButton active={activeTab === 'rules'} onClick={() => setActiveTab('rules')} icon={<Settings size={15} />} label="Rules" count={rulesData?.rules?.length} />
        <TabButton active={activeTab === 'history'} onClick={() => { setActiveTab('history'); refetchExec(); }} icon={<History size={15} />} label="Execution History" />
      </div>

      {activeTab === 'rules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {(!rulesData?.rules || rulesData.rules.length === 0) ? (
            <Card style={{ padding: '48px', textAlign: 'center' }}>
              <Zap size={36} style={{ color: 'var(--color-text-tertiary)', marginBottom: '12px' }} />
              <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: '4px' }}>No automation rules</div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginBottom: '16px' }}>Create rules to automatically respond to website events</div>
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus size={16} /> Create First Rule
              </Button>
            </Card>
          ) : (
            rulesData.rules.map((rule: any) => (
              <RuleCard key={rule.id} rule={rule} onToggle={handleToggle} onDelete={handleDelete} />
            ))
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Recent Executions</h3>
          {(!execData?.executions || execData.executions.length === 0) ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-tertiary)' }}>
              <Clock size={28} style={{ marginBottom: '8px', opacity: 0.5 }} />
              <div style={{ fontSize: '14px' }}>No executions yet</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {execData.executions.map((exec: any, i: number) => (
                <div key={exec.id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0',
                  borderBottom: i < execData.executions.length - 1 ? '1px solid var(--border-color)' : 'none',
                }}>
                  {exec.status === 'success' ? (
                    <CheckCircle size={18} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                  ) : (
                    <XCircle size={18} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{exec.ruleName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                      Triggered by {exec.triggerEvent} &middot; {exec.executionTimeMs}ms
                    </div>
                  </div>
                  <Badge variant={exec.status === 'success' ? 'success' : exec.status === 'partial' ? 'warning' : 'danger'}>
                    {exec.status}
                  </Badge>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                    {formatDateTime(exec.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <CreateRuleModal isOpen={showCreate} onClose={() => { setShowCreate(false); refetch(); }} />
    </div>
  );
}

function RuleCard({ rule, onToggle, onDelete }: { rule: any; onToggle: (id: string) => void; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card style={{
      padding: '16px 20px',
      opacity: rule.enabled ? 1 : 0.6,
      borderColor: rule.enabled ? 'rgba(139, 92, 246, 0.15)' : 'var(--border-color)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          onClick={() => onToggle(rule.id)}
          style={{
            width: '36px', height: '20px', borderRadius: '10px', flexShrink: 0,
            background: rule.enabled ? '#8b5cf6' : 'rgba(255,255,255,0.1)',
            position: 'relative', transition: 'background var(--transition-fast)',
          }}
        >
          <div style={{
            width: '16px', height: '16px', borderRadius: '50%', background: '#fff',
            position: 'absolute', top: '2px',
            left: rule.enabled ? '18px' : '2px',
            transition: 'left var(--transition-fast)',
          }} />
        </button>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: 600 }}>{rule.name}</span>
            <Badge>{rule.triggerType.replace(/_/g, ' ')}</Badge>
          </div>
          {rule.description && (
            <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{rule.description}</div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {rule.triggerCount > 0 && (
            <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
              Triggered {rule.triggerCount}x
            </span>
          )}
          <button onClick={() => setExpanded(!expanded)} style={{ padding: '4px', color: 'var(--color-text-tertiary)' }}>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button onClick={() => onDelete(rule.id)} style={{ padding: '4px', color: 'var(--color-text-tertiary)' }}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Conditions</div>
              {rule.conditions.length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--color-text-tertiary)' }}>No conditions (always triggers)</div>
              ) : (
                rule.conditions.map((c: any, i: number) => (
                  <div key={i} style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>
                    <code style={{ background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                      {c.field} {c.operator} {JSON.stringify(c.value)}
                    </code>
                  </div>
                ))
              )}
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-tertiary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</div>
              {rule.actions.map((a: any, i: number) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px',
                }}>
                  <Zap size={12} style={{ color: '#8b5cf6' }} />
                  {a.type.replace(/_/g, ' ')}
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: '12px', display: 'flex', gap: '16px' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
              Cooldown: {rule.cooldownMinutes} min
            </span>
            {rule.lastTriggeredAt && (
              <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                Last triggered: {formatDateTime(rule.lastTriggeredAt)}
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function CreateRuleModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState('issue_detected');
  const [actionType, setActionType] = useState('create_alert');
  const [cooldown, setCooldown] = useState('60');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name) return;
    setSaving(true);
    try {
      await api.automation.createRule({
        name,
        description: description || undefined,
        triggerType,
        actions: [{ type: actionType, config: {} }],
        cooldownMinutes: parseInt(cooldown) || 60,
      });
      onClose();
    } catch (err) {
      console.error('Failed to create rule:', err);
    }
    setSaving(false);
  };

  return (
    <Modal isOpen={isOpen} title="Create Automation Rule" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '0 0 16px' }}>
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px', display: 'block' }}>Rule Name</label>
          <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alert on critical outage" />
        </div>
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px', display: 'block' }}>Description</label>
          <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" />
        </div>
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px', display: 'block' }}>Trigger</label>
          <Select value={triggerType} onChange={e => setTriggerType(e.target.value)}>
            {TRIGGER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </div>
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px', display: 'block' }}>Action</label>
          <Select value={actionType} onChange={e => setActionType(e.target.value)}>
            {ACTION_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
          </Select>
        </div>
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px', display: 'block' }}>Cooldown (minutes)</label>
          <Input type="number" value={cooldown} onChange={e => setCooldown(e.target.value)} placeholder="60" />
        </div>
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '8px' }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={!name || saving}>
            {saving ? 'Creating...' : 'Create Rule'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function TabButton({ active, onClick, icon, label, count }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count?: number }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '10px 16px', borderRadius: 'var(--radius-md)',
        fontSize: '13px', fontWeight: 500,
        background: active ? 'rgba(139, 92, 246, 0.15)' : 'rgba(255,255,255,0.03)',
        color: active ? '#c4b5fd' : 'var(--color-text-secondary)',
        border: `1px solid ${active ? 'rgba(139, 92, 246, 0.25)' : 'var(--border-color)'}`,
        transition: 'all var(--transition-fast)',
      }}
    >
      {icon} {label}
      {count !== undefined && count > 0 && (
        <span style={{
          fontSize: '11px', fontWeight: 600, padding: '1px 7px', borderRadius: 'var(--radius-full)',
          background: 'rgba(139, 92, 246, 0.2)',
        }}>{count}</span>
      )}
    </button>
  );
}
