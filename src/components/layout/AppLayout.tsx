import { ReactNode, useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { issues, alerts } from '../../data/mockData';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const openIssues = issues.filter(i => i.status !== 'resolved').length;
  const unreadAlerts = alerts.filter(a => !a.read).length;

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
