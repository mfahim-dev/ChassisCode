import { Suspense, lazy } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Navbar from './components/Navbar.jsx';
import { useSmoothScroll } from './hooks/useSmoothScroll.js';
import HomePage from './pages/HomePage.jsx';
import CarPage from './pages/CarPage.jsx';
import CodeRedirectPage from './pages/CodeRedirectPage.jsx';
import EnginePage from './pages/EnginePage.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

const ComparePage = lazy(() => import('./pages/ComparePage.jsx'));
const FamilyTreePage = lazy(() => import('./pages/FamilyTreePage.jsx'));
const CommunityHubPage = lazy(() => import('./pages/CommunityHubPage.jsx'));
const GaragePage = lazy(() => import('./pages/GaragePage.jsx'));
const PublicGaragePage = lazy(() => import('./pages/PublicGaragePage.jsx'));
const LabPage = lazy(() => import('./pages/LabPage.jsx'));

const FOOTER_LINKS = [
  { to: '/', label: 'Explore' },
  { to: '/compare', label: 'Compare' },
  { to: '/family-tree', label: 'Family Tree' },
  { to: '/hub', label: 'Community' },
  { to: '/lab', label: 'Engine Bench' },
  { to: '/garage', label: 'My Garage' },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

function SmoothScrollManager() {
  const { pathname } = useLocation();
  useSmoothScroll(pathname);
  return null;
}

function RouteSkeleton() {
  return (
    <div className="space-y-6 animate-pulse motion-reduce:animate-none" role="status">
      <div className="border-b border-bp-line pb-5 space-y-2">
        <div className="h-3.5 w-40 rounded-sm bg-bp-panel-elevated" />
        <div className="h-9 w-64 rounded-sm bg-bp-panel-elevated" />
      </div>
      <div className="h-64 w-full rounded-sm bg-bp-panel border border-bp-line" />
      <span className="sr-only">Loading page...</span>
    </div>
  );
}

function LabSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-label="Loading Engine Bench"
    >
      <div className="border-b border-bp-line pb-5 space-y-2">
        <div className="h-3.5 w-44 rounded-sm bg-bp-panel-elevated" />
        <div className="h-9 w-72 rounded-sm bg-bp-panel-elevated" />
        <div className="h-4 w-full max-w-xl rounded-sm bg-bp-panel" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-[420px] sm:h-[520px] rounded-sm bg-bp-panel border border-bp-line" />
        <div className="h-[420px] sm:h-[520px] rounded-sm bg-bp-panel border border-bp-line p-4 space-y-4">
          <div className="h-5 w-36 rounded-sm bg-bp-panel-elevated" />
          <div className="h-11 w-full rounded-sm bg-bp-ground" />
          <div className="h-11 w-full rounded-sm bg-bp-ground" />
          <div className="h-24 w-full rounded-sm bg-bp-ground" />
        </div>
      </div>
      <span className="sr-only">Loading Engine Bench...</span>
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="max-w-xl mx-auto py-12">
      <div className="bg-bp-panel border border-bp-line rounded-sm p-6 sm:p-8 space-y-4">
        <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold">
          Error 404 · Route Not Found
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold uppercase text-bp-ink">
          Archive record not found
        </h1>
        <p className="text-sm text-bp-muted">
          The page you requested does not exist in the ChassisCode archive, or the URL may have
          changed. Return to the catalog or compare two vehicles directly.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/"
            className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-sm font-mono-telemetry text-bp-ink hover:bg-bp-ground transition-colors ${FOCUS_RING}`}
          >
            Explore catalog
          </Link>
          <Link
            to="/compare"
            className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-sm font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
          >
            Compare vehicles
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <div className="min-h-screen bg-transparent text-bp-ink flex flex-col">
          <SmoothScrollManager />
        <a
          href="#main-content"
          className={`sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:items-center focus:min-h-[44px] focus:px-4 focus:rounded-sm focus:bg-bp-panel-elevated focus:border focus:border-bp-gold focus:text-bp-ink focus:text-sm focus:font-mono-telemetry ${FOCUS_RING}`}
        >
          Skip to main content
        </a>
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 focus:outline-none"
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cars/:make/:model/:generation" element={<CarPage />} />
            <Route path="/c/:code" element={<CodeRedirectPage />} />
            <Route path="/engines/:code" element={<EnginePage />} />
            <Route
              path="/compare"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <ComparePage />
                </Suspense>
              }
            />
            <Route
              path="/family-tree"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <FamilyTreePage />
                </Suspense>
              }
            />
            <Route
              path="/hub"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <CommunityHubPage />
                </Suspense>
              }
            />
            <Route
              path="/garage"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <GaragePage />
                </Suspense>
              }
            />
            <Route
              path="/garage/u/:username"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <PublicGaragePage />
                </Suspense>
              }
            />
            <Route
              path="/lab"
              element={
                <Suspense fallback={<LabSkeleton />}>
                  <LabPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="border-t border-bp-line mt-12 bg-bp-panel">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4 text-xs text-bp-muted">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="font-mono-telemetry text-bp-ink">
                ChassisCode · Automotive Engineering Archive
              </p>
              <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-1">
                {FOOTER_LINKS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`min-h-[44px] inline-flex items-center font-mono-telemetry text-bp-muted hover:text-bp-gold transition-colors rounded-sm ${FOCUS_RING}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <p className="border-t border-bp-line/60 pt-3">
              Every technical figure is linked to its source. Unknown values remain Not verified.
            </p>
          </div>
        </footer>
        </div>
      </AuthProvider>
    </MotionConfig>
  );
}
