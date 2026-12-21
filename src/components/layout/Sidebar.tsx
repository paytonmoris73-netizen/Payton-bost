import { useNavigate } from 'react-router-dom';
import { Home, Compass, GitCompareArrows, Users, Bookmark, User, Sparkles, TrendingUp, Settings } from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  currentPath: string;
  mobile?: boolean;
  onNavigate?: () => void;
}

const navItems = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/explore', label: 'Explore', icon: Compass },
  { path: '/compare', label: 'Compare', icon: GitCompareArrows },
  { path: '/community', label: 'Community', icon: Users },
  { path: '/collections', label: 'Collections', icon: Bookmark },
  { path: '/ai', label: 'FINDA AI', icon: Sparkles },
];

const secondaryItems = [
  { path: '/trending', label: 'Trending', icon: TrendingUp },
  { path: '/profile', label: 'Profile', icon: User },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ collapsed, currentPath, mobile, onNavigate }: SidebarProps) {
  const navigate = useNavigate();

  function handleNav(path: string) {
    navigate(path);
    onNavigate?.();
  }

  function isActive(path: string) {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  }

  return (
    <nav className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobile ? 'sidebar--mobile' : ''}`}>
      <div className="sidebar-nav">
        <div className="sidebar-section">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`sidebar-item ${isActive(item.path) ? 'sidebar-item--active' : ''}`}
              onClick={() => handleNav(item.path)}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={20} />
              {!collapsed && <span className="sidebar-label">{item.label}</span>}
              {item.path === '/ai' && !collapsed && <span className="badge badge--accent" style={{ marginLeft: 'auto', fontSize: 10 }}>NEW</span>}
            </button>
          ))}
        </div>
        <div className="sidebar-divider" />
        <div className="sidebar-section">
          {!collapsed && <div className="sidebar-section-title">More</div>}
          {secondaryItems.map(item => (
            <button
              key={item.path}
              className={`sidebar-item ${isActive(item.path) ? 'sidebar-item--active' : ''}`}
              onClick={() => handleNav(item.path)}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={20} />
              {!collapsed && <span className="sidebar-label">{item.label}</span>}
            </button>
          ))}
        </div>
      </div>

      <style>{`
        .sidebar {
          width: var(--sidebar-width);
          flex-shrink: 0;
          background: var(--bg-primary);
          border-right: 1px solid var(--border-primary);
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          overflow-x: hidden;
          transition: width 0.2s ease;
        }
        .sidebar--collapsed { width: 60px; }
        .sidebar--mobile {
          width: 100%;
          border-right: none;
          padding-top: var(--space-4);
        }
        .sidebar-nav {
          padding: var(--space-3);
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .sidebar-section {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .sidebar-section-title {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-tertiary);
          padding: var(--space-2) var(--space-3);
          margin-top: var(--space-1);
        }
        .sidebar-divider {
          height: 1px;
          background: var(--border-secondary);
          margin: var(--space-2) var(--space-3);
        }
        .sidebar-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-2) var(--space-3);
          border-radius: var(--radius-md);
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
          transition: all var(--transition-fast);
          white-space: nowrap;
        }
        .sidebar-item:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
        .sidebar-item--active {
          background: var(--bg-active);
          color: var(--text-primary);
          font-weight: 600;
        }
        .sidebar-item svg { flex-shrink: 0; }
        .sidebar--collapsed .sidebar-item {
          justify-content: center;
          padding: var(--space-2);
        }
        .sidebar--collapsed .sidebar-section-title,
        .sidebar--collapsed .sidebar-divider { display: none; }
        @media (max-width: 768px) {
          .sidebar:not(.sidebar--mobile) { display: none; }
        }
      `}</style>
    </nav>
  );
}
