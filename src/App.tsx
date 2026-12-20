import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './components/landing/LandingPage';
import { Dashboard } from './components/dashboard/Dashboard';
import { Websites } from './components/websites/Websites';
import { WebsiteDetails } from './components/websites/WebsiteDetails';
import { Issues } from './components/issues/Issues';
import { Alerts } from './components/alerts/Alerts';
import { Reports } from './components/reports/Reports';
import { Scanner } from './components/scanner/Scanner';
import { Agency } from './components/agency/Agency';
import { Settings } from './components/settings/Settings';
import { AIInsights } from './components/ai/AIInsights';
import { Automation } from './components/automation/Automation';
import { Protection } from './components/protection/Protection';

export default function App() {
  return (
    <BrowserRouter>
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
      </Routes>
    </BrowserRouter>
  );
}
