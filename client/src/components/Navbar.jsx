import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, Search, X } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Explore' },
  { to: '/compare', label: 'Compare' },
  { to: '/lab', label: 'Engine Bench' },
  { to: '/family-tree', label: 'Family Tree' },
  { to: '/hub', label: 'Community' },
];

export default function Navbar() {
  const [codeInput, setCodeInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (!cleaned) return;
    navigate(`/c/${encodeURIComponent(cleaned)}`);
    setCodeInput('');
    setMenuOpen(false);
  }

  function isActive(to) {
    if (to === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/cars/') || location.pathname.startsWith('/engines/');
    }
    return location.pathname.startsWith(to);
  }

  return (
    <header className="border-b border-[#3D6A99] bg-[#0B2F55] sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 text-[#F4F8FC] hover:text-white transition-colors min-h-[44px]"
          >
            <span className="inline-block w-1.5 h-6 bg-[#FFD23F]" aria-hidden="true" />
            <span className="font-display text-2xl font-bold uppercase tracking-wide">ChassisCode</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`font-display text-base uppercase tracking-wider py-2 min-h-[44px] inline-flex items-center border-b-2 transition-colors ${
                    active
                      ? 'border-[#FFD23F] text-[#F4F8FC]'
                      : 'border-transparent text-[#B7CCE3] hover:text-[#F4F8FC]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <form onSubmit={handleSubmit} className="hidden sm:flex items-center gap-2" role="search">
            <label htmlFor="chassis-jump" className="sr-only">
              Jump by chassis code
            </label>
            <div className="relative w-56">
              <Search
                className="w-4 h-4 text-[#B7CCE3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="chassis-jump"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Jump by code (BNR-34)"
                className="w-full min-h-[44px] pl-9 pr-3 bg-[#0F3A66] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3] font-mono-telemetry"
              />
            </div>
            <button
              type="submit"
              aria-label="Go to chassis code"
              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center bg-[#0F3A66] border border-[#3D6A99] hover:border-[#FFD23F] text-[#F4F8FC] rounded-sm transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-[#0F3A66] border border-[#3D6A99] hover:border-[#FFD23F] text-[#F4F8FC] rounded-sm cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-panel"
          className="md:hidden border-t border-[#3D6A99] bg-[#0F3A66] px-4 py-4 space-y-4"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`font-display text-lg uppercase tracking-wider px-3 py-2 min-h-[44px] inline-flex items-center border-l-2 ${
                    active
                      ? 'border-[#FFD23F] bg-[#14477A] text-[#F4F8FC]'
                      : 'border-transparent text-[#B7CCE3] hover:text-[#F4F8FC]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <form onSubmit={handleSubmit} className="sm:hidden flex items-center gap-2" role="search">
            <label htmlFor="chassis-jump-mobile" className="sr-only">
              Jump by chassis code
            </label>
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#B7CCE3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="chassis-jump-mobile"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Jump by code (BNR-34)"
                className="w-full min-h-[44px] pl-9 pr-3 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3] font-mono-telemetry"
              />
            </div>
            <button
              type="submit"
              aria-label="Go to chassis code"
              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-[#F4F8FC] rounded-sm cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
