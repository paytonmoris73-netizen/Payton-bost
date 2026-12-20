import { useState } from 'react';
import { User, Bell, Shield, Eye, Monitor, CreditCard, Users, Moon, Sun } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { DEMO_LABEL } from '../../data/mockData';

type SettingsTab = 'profile' | 'notifications' | 'monitoring' | 'security' | 'appearance' | 'billing' | 'team';

export function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [darkMode, setDarkMode] = useState(true);

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Profile', icon: <User size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
    { id: 'monitoring', label: 'Monitoring', icon: <Monitor size={18} /> },
    { id: 'security', label: 'Security', icon: <Shield size={18} /> },
    { id: 'appearance', label: 'Appearance', icon: <Eye size={18} /> },
    { id: 'billing', label: 'Billing', icon: <CreditCard size={18} /> },
    { id: 'team', label: 'Team', icon: <Users size={18} /> },
  ];

  const ToggleSwitch = ({ enabled, onChange }: { enabled: boolean; onChange: () => void }) => (
    <button
      onClick={onChange}
      style={{
        width: '44px', height: '24px', borderRadius: '12px',
        background: enabled ? 'var(--color-primary)' : 'rgba(255,255,255,0.1)',
        position: 'relative', transition: 'background var(--transition-fast)',
        flexShrink: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: '2px',
        left: enabled ? '22px' : '2px',
        width: '20px', height: '20px', borderRadius: '50%',
        background: '#fff', transition: 'left var(--transition-fast)',
      }} />
    </button>
  );

  const SettingRow = ({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) => (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '16px 0', borderBottom: '1px solid var(--border-color)', gap: '16px',
    }}>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: description ? '2px' : 0 }}>{label}</p>
        {description && <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>{description}</p>}
      </div>
      {children}
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>Settings</h1>
        <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{DEMO_LABEL}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '32px' }}>
        {/* Sidebar tabs */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 14px', borderRadius: 'var(--radius-md)',
                fontSize: '13px', fontWeight: activeTab === tab.id ? 500 : 400,
                color: activeTab === tab.id ? 'var(--color-text)' : 'var(--color-text-secondary)',
                background: activeTab === tab.id ? 'var(--color-primary-muted)' : 'transparent',
                textAlign: 'left', transition: 'all var(--transition-fast)',
              }}
            >
              <span style={{ color: activeTab === tab.id ? 'var(--color-primary)' : undefined }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div>
          {activeTab === 'profile' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Profile Information</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '400px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--color-primary), #7c3aed)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <User size={28} color="#fff" />
                  </div>
                  <Button variant="outline" size="sm">Change Avatar</Button>
                </div>
                <Input label="Full Name" defaultValue="Demo User" />
                <Input label="Email" defaultValue="demo@leadguard.com" type="email" />
                <Input label="Company" defaultValue="My Business" />
                <Button variant="primary" style={{ alignSelf: 'flex-start' }}>Save Changes</Button>
              </div>
            </Card>
          )}

          {activeTab === 'notifications' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Notification Preferences</h2>
              <SettingRow label="Email Notifications" description="Receive alerts via email when issues are detected">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="SMS Notifications" description="Get text messages for critical alerts">
                <ToggleSwitch enabled={false} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Slack Integration" description="Send alerts to your Slack workspace">
                <ToggleSwitch enabled={false} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Weekly Report Email" description="Receive a weekly summary of all monitored websites">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Alert Frequency" description="How often to send repeated alerts for the same issue">
                <Select
                  value="30"
                  onChange={() => {}}
                  options={[
                    { value: '15', label: 'Every 15 min' },
                    { value: '30', label: 'Every 30 min' },
                    { value: '60', label: 'Every hour' },
                    { value: '360', label: 'Every 6 hours' },
                  ]}
                />
              </SettingRow>
            </Card>
          )}

          {activeTab === 'monitoring' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Monitoring Preferences</h2>
              <SettingRow label="Default Check Interval" description="How often to check your websites">
                <Select
                  value="5"
                  onChange={() => {}}
                  options={[
                    { value: '1', label: 'Every minute' },
                    { value: '5', label: 'Every 5 minutes' },
                    { value: '15', label: 'Every 15 minutes' },
                    { value: '60', label: 'Every hour' },
                  ]}
                />
              </SettingRow>
              <SettingRow label="SSL Monitoring" description="Check SSL certificate expiration">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Visual Change Detection" description="Detect unexpected visual changes on pages">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Form Testing" description="Periodically test form submissions">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Security Settings</h2>
              <SettingRow label="Two-Factor Authentication" description="Add an extra layer of security to your account">
                <Button variant="outline" size="sm">Enable</Button>
              </SettingRow>
              <SettingRow label="Change Password" description="Update your account password">
                <Button variant="outline" size="sm">Change</Button>
              </SettingRow>
              <SettingRow label="API Keys" description="Manage API keys for integrations">
                <Button variant="outline" size="sm">Manage</Button>
              </SettingRow>
              <SettingRow label="Active Sessions" description="View and manage active login sessions">
                <Badge variant="success">1 Active</Badge>
              </SettingRow>
            </Card>
          )}

          {activeTab === 'appearance' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Appearance</h2>
              <SettingRow label="Theme" description="Choose your preferred theme">
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => setDarkMode(true)}
                    style={{
                      padding: '8px 16px', borderRadius: 'var(--radius-md)',
                      background: darkMode ? 'var(--color-primary-muted)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${darkMode ? 'var(--color-primary)' : 'var(--glass-border)'}`,
                      display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px',
                      color: darkMode ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    }}
                  >
                    <Moon size={14} /> Dark
                  </button>
                  <button
                    onClick={() => setDarkMode(false)}
                    style={{
                      padding: '8px 16px', borderRadius: 'var(--radius-md)',
                      background: !darkMode ? 'var(--color-primary-muted)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${!darkMode ? 'var(--color-primary)' : 'var(--glass-border)'}`,
                      display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px',
                      color: !darkMode ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    }}
                  >
                    <Sun size={14} /> Light
                  </button>
                </div>
              </SettingRow>
              <SettingRow label="Compact Mode" description="Reduce spacing in the interface">
                <ToggleSwitch enabled={false} onChange={() => {}} />
              </SettingRow>
              <SettingRow label="Sidebar" description="Show or hide the sidebar by default">
                <ToggleSwitch enabled={true} onChange={() => {}} />
              </SettingRow>
            </Card>
          )}

          {activeTab === 'billing' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Billing & Subscription</h2>
              <div style={{
                padding: '20px', background: 'rgba(74,124,255,0.04)',
                borderRadius: 'var(--radius-lg)', border: '1px solid rgba(74,124,255,0.1)',
                marginBottom: '24px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Professional Plan</h3>
                  <Badge variant="info">Active</Badge>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>$49/month &middot; Renews Jan 15, 2025</p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button variant="outline" size="sm">Change Plan</Button>
                  <Button variant="ghost" size="sm">Cancel</Button>
                </div>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', textAlign: 'center' }}>
                Payment processing will be integrated in a future update.
              </p>
            </Card>
          )}

          {activeTab === 'team' && (
            <Card>
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '24px' }}>Team Settings</h2>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '24px' }}>
                Invite team members to collaborate on website monitoring.
              </p>
              <div style={{
                padding: '12px 16px', borderRadius: 'var(--radius-md)',
                background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginBottom: '16px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--color-primary), #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={16} color="#fff" />
                  </div>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500 }}>Demo User</p>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>Owner</p>
                  </div>
                </div>
                <Badge variant="info" size="sm">Admin</Badge>
              </div>
              <Button variant="outline" icon={<Plus size={14} />}>Invite Member</Button>
              <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '16px' }}>
                Team features will be available in a future update.
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Responsive override for settings sidebar */}
      <style>{`
        @media (max-width: 768px) {
          div[style*="grid-template-columns: 200px 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function Plus({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
