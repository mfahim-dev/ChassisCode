import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import CarPage from './pages/CarPage.jsx';
import CodeRedirectPage from './pages/CodeRedirectPage.jsx';
import EnginePage from './pages/EnginePage.jsx';
import ComparePage from './pages/ComparePage.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-[#08090B] text-[#F3F4F6] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cars/:make/:model/:generation" element={<CarPage />} />
          <Route path="/c/:code" element={<CodeRedirectPage />} />
          <Route path="/engines/:code" element={<EnginePage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[#252A34] mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#9CA3AF]">
          <p className="font-mono-telemetry">ChassisCode · Every figure linked to its source</p>
          <p>Unknown figures are shown honestly as Not verified.</p>
        </div>
      </footer>
    </div>
  );
}
