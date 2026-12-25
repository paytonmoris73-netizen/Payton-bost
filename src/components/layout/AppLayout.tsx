import { ReactNode, useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { useData } from '../../lib/DataContext';
import { issues as mockIssues, alerts as mockAlerts } from '../../data/mockData';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const { backendAvailable } = useData();
  const [issueCount, setIssueCount] = useState(0);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (backendAvailable) {
      fetch('/api/dashboard/stats')
        .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
        .then(data => {
          setIssueCount(data.activeIssues ?? 0);
          setAlertCount(data.unreadAlerts ?? 0);
        })
        .catch(() => {
          // Live mode: don't show demo numbers as if they were real.
          setIssueCount(0);
          setAlertCount(0);
        });
    } else {
      setIssueCount(mockIssues.filter(i => i.status !== 'resolved').length);
      setAlertCount(mockAlerts.filter(a => !a.read).length);
    }
  }, [backendAvailable]);

  const openIssues = issueCount;
  const unreadAlerts = alertCount;

  if (isMobile) {
    return (
      <div style={{ paddingTop: '56px', minHeight: '100vh' }}>
        <MobileNav />
        <main style={{ padding: '20px 16px', maxWidth: '100%', overflowX: 'hidden' }}>
          {children}
        </main>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar issueCount={openIssues} alertCount={unreadAlerts} />
      <main style={{
        marginLeft: 'var(--sidebar-width)',
        flex: 1,
        padding: '32px 40px',
        maxWidth: 'calc(100vw - var(--sidebar-width))',
        overflowX: 'hidden',
        transition: 'margin-left var(--transition-normal)',
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
