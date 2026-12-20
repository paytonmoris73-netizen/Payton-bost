import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Globe, AlertTriangle, Bell, BarChart3,
  Building2, Settings, ChevronLeft, ChevronRight, LogOut, User, Scan,
  Brain, Zap, Shield
} from 'lucide-react';
import { Logo } from '../ui/Logo';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
  badge?: number;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/app' },
  { id: 'websites', label: 'Websites', icon: <Globe size={20} />, path: '/app/websites' },
  { id: 'issues', label: 'Issues', icon: <AlertTriangle size={20} />, path: '/app/issues' },
  { id: 'alerts', label: 'Alerts', icon: <Bell size={20} />, path: '/app/alerts' },
  { id: 'reports', label: 'Reports', icon: <BarChart3 size={20} />, path: '/app/reports' },
  { id: 'scanner', label: 'Scanner', icon: <Scan size={20} />, path: '/app/scanner' },
  { id: 'ai', label: 'AI Intelligence', icon: <Brain size={20} />, path: '/app/ai' },
  { id: 'automation', label: 'Automation', icon: <Zap size={20} />, path: '/app/automation' },
  { id: 'protection', label: 'Protection', icon: <Shield size={20} />, path: '/app/protection' },
  { id: 'agency', label: 'Agency', icon: <Building2 size={20} />, path: '/app/agency' },
];

const bottomItems: NavItem[] = [
  { id: 'settings', label: 'Settings', icon: <Settings size={20} />, path: '/app/settings' },
];

interface SidebarProps {
  issueCount?: number;
  alertCount?: number;
}

export function Sidebar({ issueCount = 0, alertCount = 0 }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(path);
  };

  const items = navItems.map(item => {
    if (item.id === 'issues') return { ...item, badge: issueCount };
    if (item.id === 'alerts') return { ...item, badge: alertCount };
    return item;
  });

  return (
    <aside
      style={{
        width: collapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(10, 10, 15, 0.95)',
        backdropFilter: 'blur(20px)',
        borderRight: '1px solid var(--border-color)',
        transition: 'width var(--transition-normal)',
        overflow: 'hidden',
      }}
    >
      {/* Logo area */}
      <div style={{
        padding: collapsed ? '20px 14px' : '20px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        borderBottom: '1px solid var(--border-color)',
        minHeight: '68px',
      }}>
        <div onClick={() => navigate('/app')} style={{ cursor: 'pointer' }}>
          <Logo size={28} showText={!collapsed} />
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            width: '28px',
            height: '28px',
            display: collapsed ? 'none' : 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--color-text-tertiary)',
            transition: 'all var(--transition-fast)',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--color-bg-hover)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
        >
          <ChevronLeft size={16} />
        </button>
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            style={{
              position: 'absolute',
              right: '-12px',
              top: '76px',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--border-color)',
              color: 'var(--color-text-tertiary)',
              zIndex: 10,
            }}
          >
            <ChevronRight size={12} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {items.map(item => {
            const active = isActive(item.path);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: collapsed ? '10px 14px' : '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  color: active ? 'var(--color-text)' : 'var(--color-text-secondary)',
                  background: active ? 'var(--color-primary-muted)' : 'transparent',
                  transition: 'all var(--transition-fast)',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  position: 'relative',
                  fontSize: '14px',
                  fontWeight: active ? 500 : 400,
                  width: '100%',
                }}
                onMouseEnter={e => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--color-bg-hover)';
                }}
                onMouseLeave={e => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
                title={collapsed ? item.label : undefined}
              >
                <span style={{ display: 'flex', flexShrink: 0, color: active ? 'var(--color-primary)' : undefined }}>
                  {item.icon}
                </span>
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '1px 7px',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--color-danger-muted)',
                    color: 'var(--color-danger)',
                  }}>
                    {item.badge}
                  </span>
                )}
                {collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '6px',
                    right: '8px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: 'var(--color-danger)',
                  }} />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom section */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--border-color)' }}>
        {bottomItems.map(item => {
          const active = isActive(item.path);
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                color: active ? 'var(--color-text)' : 'var(--color-text-secondary)',
                background: active ? 'var(--color-primary-muted)' : 'transparent',
                transition: 'all var(--transition-fast)',
                justifyContent: collapsed ? 'center' : 'flex-start',
                fontSize: '14px',
                width: '100%',
              }}
              onMouseEnter={e => {
                if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--color-bg-hover)';
              }}
              onMouseLeave={e => {
                if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <span style={{ display: 'flex', flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}

        {/* User section */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 14px',
          marginTop: '4px',
          borderRadius: 'var(--radius-md)',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: 'var(--radius-full)',
            background: 'linear-gradient(135deg, var(--color-primary), #7c3aed)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <User size={16} color="#fff" />
          </div>
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 500, lineHeight: 1.2 }}>Demo User</div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', lineHeight: 1.2 }}>Pro Plan</div>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={() => navigate('/')}
              style={{
                width: '28px', height: '28px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--color-text-tertiary)',
              }}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
