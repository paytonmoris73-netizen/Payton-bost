import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Globe, AlertTriangle, Bell, BarChart3, Building2, Settings, Menu, X, Scan, Brain, Zap, Shield } from 'lucide-react';
import { Logo } from '../ui/Logo';

const navItems = [
  { label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/app' },
  { label: 'Websites', icon: <Globe size={20} />, path: '/app/websites' },
  { label: 'Issues', icon: <AlertTriangle size={20} />, path: '/app/issues' },
  { label: 'Alerts', icon: <Bell size={20} />, path: '/app/alerts' },
  { label: 'Reports', icon: <BarChart3 size={20} />, path: '/app/reports' },
  { label: 'Scanner', icon: <Scan size={20} />, path: '/app/scanner' },
  { label: 'AI Intelligence', icon: <Brain size={20} />, path: '/app/ai' },
  { label: 'Automation', icon: <Zap size={20} />, path: '/app/automation' },
  { label: 'Protection', icon: <Shield size={20} />, path: '/app/protection' },
  { label: 'Agency', icon: <Building2 size={20} />, path: '/app/agency' },
  { label: 'Settings', icon: <Settings size={20} />, path: '/app/settings' },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <header style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        background: 'rgba(10, 10, 15, 0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        zIndex: 200,
      }}>
        <Logo size={24} showText />
        <button
          onClick={() => setOpen(!open)}
          style={{
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text)',
          }}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            top: '56px',
            zIndex: 199,
            background: 'rgba(10, 10, 15, 0.98)',
            backdropFilter: 'blur(20px)',
            padding: '16px',
            overflowY: 'auto',
          }}
        >
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {navItems.map(item => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => { navigate(item.path); setOpen(false); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    color: active ? 'var(--color-text)' : 'var(--color-text-secondary)',
                    background: active ? 'var(--color-primary-muted)' : 'transparent',
                    fontSize: '15px',
                    fontWeight: active ? 500 : 400,
                    width: '100%',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ color: active ? 'var(--color-primary)' : undefined }}>{item.icon}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div style={{
            marginTop: '24px',
            padding: '16px',
            borderTop: '1px solid var(--border-color)',
          }}>
            <button
              onClick={() => { navigate('/'); setOpen(false); }}
              style={{
                fontSize: '14px',
                color: 'var(--color-text-tertiary)',
                padding: '8px 0',
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </>
  );
}
