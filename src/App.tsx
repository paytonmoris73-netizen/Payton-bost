import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { ComparePage } from './pages/ComparePage';
import { CreateComparisonPage } from './pages/CreateComparisonPage';
import { ComparisonDetailPage } from './pages/ComparisonDetailPage';
import { CommunityPage } from './pages/CommunityPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AIPage } from './pages/AIPage';
import { ProductDetailPage } from './pages/ProductDetailPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/compare/new" element={<CreateComparisonPage />} />
            <Route path="/compare/:id" element={<ComparisonDetailPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/community/new" element={<CommunityPage />} />
            <Route path="/community/:id" element={<CommunityPage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/collections/new" element={<CollectionsPage />} />
            <Route path="/collections/:id" element={<CollectionsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:username" element={<ProfilePage />} />
            <Route path="/ai" element={<AIPage />} />
            <Route path="/product/:id" element={<ProductDetailPage />} />
            <Route path="/trending" element={<Navigate to="/explore?sort=trending" replace />} />
            <Route path="/settings" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
