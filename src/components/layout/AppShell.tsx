import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="app-shell">
      <TopBar
        onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
        onSidebarToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        sidebarCollapsed={sidebarCollapsed}
      />
      <div className="app-body">
        <Sidebar collapsed={sidebarCollapsed} currentPath={location.pathname} />
        <main className="app-main">
          <div className="app-content">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileNav currentPath={location.pathname} />
      {mobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <Sidebar collapsed={false} currentPath={location.pathname} mobile onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <style>{`
        .app-shell {
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
        }
        .app-body {
          display: flex;
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .app-main {
          flex: 1;
          min-width: 0;
          overflow-y: auto;
          overflow-x: hidden;
          background: var(--bg-secondary);
        }
        .app-content {
          min-height: calc(100vh - var(--topbar-height) - 60px);
        }
        .mobile-overlay {
          display: none;
          position: fixed;
          inset: 0;
          z-index: 100;
          background: var(--bg-overlay);
        }
        .mobile-drawer {
          width: 280px;
          height: 100%;
          background: var(--bg-primary);
          border-right: 1px solid var(--border-primary);
          overflow-y: auto;
        }
        @media (max-width: 768px) {
          .mobile-overlay { display: block; }
          .app-content { padding-bottom: 72px; }
        }
      `}</style>
    </div>
  );
}
