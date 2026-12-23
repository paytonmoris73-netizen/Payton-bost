import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Plus, Menu, X, ChevronLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface TopBarProps {
  onMenuToggle: () => void;
  onSidebarToggle: () => void;
  sidebarCollapsed: boolean;
}

export function TopBar({ onMenuToggle, onSidebarToggle, sidebarCollapsed }: TopBarProps) {
  const navigate = useNavigate();
  const { state, dispatch, unreadNotificationCount } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const createRef = useRef<HTMLDivElement>(null);

  const unreadCount = unreadNotificationCount;

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (createRef.current && !createRef.current.contains(e.target as Node)) setCreateOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="btn-icon topbar-menu-btn" onClick={onMenuToggle} aria-label="Menu">
          <Menu size={20} />
        </button>
        <button className="btn-icon topbar-collapse-btn" onClick={onSidebarToggle} aria-label="Toggle sidebar">
          <ChevronLeft size={18} style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
        </button>
        <div className="topbar-brand" onClick={() => navigate('/')} role="button" tabIndex={0}>
          <span className="topbar-logo">FINDA</span>
        </div>
      </div>

      <div className={`topbar-search ${searchOpen ? 'topbar-search--open' : ''}`}>
        <form onSubmit={handleSearch} className="topbar-search-form">
          <Search size={16} className="topbar-search-icon" />
          <input
            ref={searchRef}
            type="text"
            className="topbar-search-input"
            placeholder="Search products, comparisons, brands..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchOpen && (
            <button type="button" className="btn-icon topbar-search-close" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}>
              <X size={16} />
            </button>
          )}
        </form>
      </div>

      <div className="topbar-right">
        <button className="btn-icon topbar-search-toggle" onClick={() => setSearchOpen(true)} aria-label="Search">
          <Search size={20} />
        </button>

        <div className="topbar-dropdown" ref={createRef}>
          <button className="btn btn-sm btn-accent topbar-create-btn" onClick={() => setCreateOpen(!createOpen)}>
            <Plus size={16} />
            <span className="topbar-create-label">Create</span>
          </button>
          {createOpen && (
            <div className="topbar-dropdown-menu">
              <button className="topbar-dropdown-item" onClick={() => { navigate('/compare/new'); setCreateOpen(false); }}>
                New Comparison
              </button>
              <button className="topbar-dropdown-item" onClick={() => { navigate('/community/new'); setCreateOpen(false); }}>
                Ask the Community
              </button>
              <button className="topbar-dropdown-item" onClick={() => { navigate('/collections/new'); setCreateOpen(false); }}>
                New Collection
              </button>
            </div>
          )}
        </div>

        <div className="topbar-dropdown" ref={notifRef}>
          <button className="btn-icon topbar-notif-btn" onClick={() => setNotifOpen(!notifOpen)} aria-label="Notifications">
            <Bell size={20} />
            {unreadCount > 0 && <span className="topbar-notif-badge">{unreadCount}</span>}
          </button>
          {notifOpen && (
            <div className="topbar-dropdown-menu topbar-notif-menu">
              <div className="topbar-notif-header">
                <span className="topbar-notif-title">Notifications</span>
                <button className="btn-ghost btn-sm" onClick={() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' })}>Mark all read</button>
              </div>
              {state.notifications.map(n => (
                <div key={n.id} className={`topbar-notif-item ${!n.read ? 'topbar-notif-item--unread' : ''}`}>
                  <div className="topbar-notif-dot" />
                  <div>
                    <div className="topbar-notif-item-title">{n.title}</div>
                    <div className="topbar-notif-item-body">{n.body}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button className="avatar avatar-sm topbar-avatar" onClick={() => navigate('/profile')}>
          Y
        </button>
      </div>

      <style>{`
        .topbar {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          height: var(--topbar-height);
          padding: 0 var(--space-5);
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          flex-shrink: 0;
          z-index: 50;
        }
        .topbar-left {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          flex-shrink: 0;
        }
        .topbar-menu-btn { display: none; }
        .topbar-brand { cursor: pointer; display: flex; align-items: center; }
        .topbar-logo {
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.04em;
          color: var(--brand-primary);
        }
        .topbar-search {
          flex: 1;
          max-width: 480px;
          margin: 0 auto;
        }
        .topbar-search-form {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg);
          padding: 0 var(--space-3);
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
        }
        .topbar-search-form:focus-within {
          border-color: var(--brand-accent);
          box-shadow: 0 0 0 3px var(--brand-accent-soft);
          background: var(--bg-primary);
        }
        .topbar-search-icon { color: var(--text-tertiary); flex-shrink: 0; }
        .topbar-search-input {
          flex: 1;
          border: none;
          background: transparent;
          padding: 8px 0;
          font-size: 13px;
          outline: none;
        }
        .topbar-search-close { display: none; }
        .topbar-search-toggle { display: none; }
        .topbar-right {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          flex-shrink: 0;
        }
        .topbar-create-btn { gap: 4px; }
        .topbar-dropdown { position: relative; }
        .topbar-dropdown-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 200px;
          background: var(--bg-elevated);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          padding: var(--space-1);
          z-index: 60;
        }
        .topbar-dropdown-item {
          display: block;
          width: 100%;
          text-align: left;
          padding: var(--space-2) var(--space-3);
          font-size: 13px;
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          transition: background var(--transition-fast);
        }
        .topbar-dropdown-item:hover { background: var(--bg-hover); }
        .topbar-notif-btn { position: relative; }
        .topbar-notif-badge {
          position: absolute;
          top: 2px;
          right: 2px;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: var(--error);
          color: white;
          font-size: 10px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .topbar-notif-menu { width: 360px; padding: 0; }
        .topbar-notif-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--border-secondary);
        }
        .topbar-notif-title { font-size: 14px; font-weight: 600; }
        .topbar-notif-item {
          display: flex;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--border-secondary);
          cursor: pointer;
          transition: background var(--transition-fast);
        }
        .topbar-notif-item:hover { background: var(--bg-hover); }
        .topbar-notif-item:last-child { border-bottom: none; }
        .topbar-notif-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: transparent;
          flex-shrink: 0;
          margin-top: 5px;
        }
        .topbar-notif-item--unread .topbar-notif-dot { background: var(--brand-accent); }
        .topbar-notif-item-title { font-size: 13px; font-weight: 500; }
        .topbar-notif-item-body { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
        .topbar-avatar {
          margin-left: var(--space-1);
          font-size: 12px;
          background: var(--brand-accent);
          color: white;
        }
        @media (max-width: 768px) {
          .topbar-menu-btn { display: flex; }
          .topbar-collapse-btn { display: none; }
          .topbar-search { display: none; }
          .topbar-search--open {
            display: block;
            position: fixed;
            inset: 0;
            max-width: none;
            z-index: 70;
            background: var(--bg-primary);
            padding: var(--space-4);
            margin: 0;
          }
          .topbar-search--open .topbar-search-close { display: flex; }
          .topbar-search-toggle { display: flex; }
          .topbar-create-label { display: none; }
          .topbar-notif-menu { width: calc(100vw - 32px); right: -48px; }
        }
        @media (min-width: 769px) {
          .topbar-menu-btn { display: none; }
        }
      `}</style>
    </header>
  );
}
