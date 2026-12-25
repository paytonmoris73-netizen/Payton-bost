import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './components/landing/LandingPage';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { NotFound } from './components/ui/NotFound';

// Pages load on demand, so the first screen downloads less.
const Dashboard = lazy(() => import('./components/dashboard/Dashboard').then(m => ({ default: m.Dashboard })));
const Websites = lazy(() => import('./components/websites/Websites').then(m => ({ default: m.Websites })));
const WebsiteDetails = lazy(() => import('./components/websites/WebsiteDetails').then(m => ({ default: m.WebsiteDetails })));
const Issues = lazy(() => import('./components/issues/Issues').then(m => ({ default: m.Issues })));
const Alerts = lazy(() => import('./components/alerts/Alerts').then(m => ({ default: m.Alerts })));
const Reports = lazy(() => import('./components/reports/Reports').then(m => ({ default: m.Reports })));
const Scanner = lazy(() => import('./components/scanner/Scanner').then(m => ({ default: m.Scanner })));
const Agency = lazy(() => import('./components/agency/Agency').then(m => ({ default: m.Agency })));
const Settings = lazy(() => import('./components/settings/Settings').then(m => ({ default: m.Settings })));
const AIInsights = lazy(() => import('./components/ai/AIInsights').then(m => ({ default: m.AIInsights })));
const Automation = lazy(() => import('./components/automation/Automation').then(m => ({ default: m.Automation })));
const Protection = lazy(() => import('./components/protection/Protection').then(m => ({ default: m.Protection })));

function PageLoading() {
  return (
    <div role="status" style={{ padding: '80px 20px', textAlign: 'center', color: 'var(--color-text-tertiary)', fontSize: '13px' }}>
      Loading…
    </div>
  );
}


export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/scanner" element={<Scanner />} />

        {/* App (with sidebar layout) */}
        <Route path="/app" element={<AppLayout><Dashboard /></AppLayout>} />
        <Route path="/app/websites" element={<AppLayout><Websites /></AppLayout>} />
        <Route path="/app/websites/:id" element={<AppLayout><WebsiteDetails /></AppLayout>} />
        <Route path="/app/issues" element={<AppLayout><Issues /></AppLayout>} />
        <Route path="/app/alerts" element={<AppLayout><Alerts /></AppLayout>} />
        <Route path="/app/reports" element={<AppLayout><Reports /></AppLayout>} />
        <Route path="/app/scanner" element={<AppLayout><Scanner /></AppLayout>} />
        <Route path="/app/agency" element={<AppLayout><Agency /></AppLayout>} />
        <Route path="/app/ai" element={<AppLayout><AIInsights /></AppLayout>} />
        <Route path="/app/automation" element={<AppLayout><Automation /></AppLayout>} />
        <Route path="/app/protection" element={<AppLayout><Protection /></AppLayout>} />
        <Route path="/app/settings" element={<AppLayout><Settings /></AppLayout>} />

        <Route path="/app/*" element={<AppLayout><NotFound /></AppLayout>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
