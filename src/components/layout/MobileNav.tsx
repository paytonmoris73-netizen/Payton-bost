import { useNavigate } from 'react-router-dom';
import { Home, Compass, GitCompareArrows, Users, Bookmark } from 'lucide-react';

interface MobileNavProps {
  currentPath: string;
}

const items = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/explore', label: 'Explore', icon: Compass },
  { path: '/compare', label: 'Compare', icon: GitCompareArrows },
  { path: '/community', label: 'Community', icon: Users },
  { path: '/collections', label: 'Saved', icon: Bookmark },
];

export function MobileNav({ currentPath }: MobileNavProps) {
  const navigate = useNavigate();

  function isActive(path: string) {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  }

  return (
    <nav className="mobile-nav">
      {items.map(item => (
        <button
          key={item.path}
          className={`mobile-nav-item ${isActive(item.path) ? 'mobile-nav-item--active' : ''}`}
          onClick={() => navigate(item.path)}
        >
          <item.icon size={20} />
          <span>{item.label}</span>
        </button>
      ))}

      <style>{`
        .mobile-nav {
          display: none;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          height: 64px;
          background: var(--bg-primary);
          border-top: 1px solid var(--border-primary);
          z-index: 40;
          padding: 0 var(--space-2);
        }
        @media (max-width: 768px) {
          .mobile-nav {
            display: flex;
            align-items: center;
            justify-content: space-around;
          }
        }
        .mobile-nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: var(--space-1) var(--space-2);
          font-size: 10px;
          font-weight: 500;
          color: var(--text-tertiary);
          transition: color var(--transition-fast);
          border-radius: var(--radius-md);
        }
        .mobile-nav-item--active { color: var(--brand-accent); }
        .mobile-nav-item:hover { color: var(--text-primary); }
      `}</style>
    </nav>
  );
}
