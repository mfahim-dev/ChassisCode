import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import CarPage from './pages/CarPage.jsx';
import CodeRedirectPage from './pages/CodeRedirectPage.jsx';
import EnginePage from './pages/EnginePage.jsx';
import ComparePage from './pages/ComparePage.jsx';
import FamilyTreePage from './pages/FamilyTreePage.jsx';
import CommunityHubPage from './pages/CommunityHubPage.jsx';

const LabPage = lazy(() => import('./pages/LabPage.jsx'));

export default function App() {
  return (
    <div className="min-h-screen bg-[#0B2F55] text-[#F4F8FC] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cars/:make/:model/:generation" element={<CarPage />} />
          <Route path="/c/:code" element={<CodeRedirectPage />} />
          <Route path="/engines/:code" element={<EnginePage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/family-tree" element={<FamilyTreePage />} />
          <Route path="/hub" element={<CommunityHubPage />} />
          <Route
            path="/lab"
            element={
              <Suspense
                fallback={
                  <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
                    Loading Engine Bench...
                  </p>
                }
              >
                <LabPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[#3D6A99] mt-12 bg-[#0F3A66]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#B7CCE3]">
          <p className="font-mono-telemetry text-[#F4F8FC]">
            ChassisCode · Automotive Engineering Archive
          </p>
          <p>Every technical figure is linked to its source. Unknown values remain Not verified.</p>
        </div>
      </footer>
    </div>
  );
}
