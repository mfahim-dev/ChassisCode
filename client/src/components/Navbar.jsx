import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'motion/react';
import { ArrowRight, Menu, Search, X } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Explore' },
  { to: '/compare', label: 'Compare' },
  { to: '/lab', label: 'Engine Bench' },
  { to: '/family-tree', label: 'Family Tree' },
  { to: '/hub', label: 'Community' },
  { to: '/garage', label: 'My Garage' },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export default function Navbar() {
  const [codeInput, setCodeInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const jumpInputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        return;
      }

      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableElement(document.activeElement)
      ) {
        const input = jumpInputRef.current;
        if (input && input.offsetParent !== null) {
          e.preventDefault();
          input.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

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
      return (
        location.pathname === '/' ||
        location.pathname.startsWith('/cars/') ||
        location.pathname.startsWith('/engines/') ||
        location.pathname.startsWith('/c/')
      );
    }
    return location.pathname.startsWith(to);
  }

  return (
    <header className="border-b border-bp-line bg-bp-ground/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8 min-w-0">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className={`flex items-center gap-2.5 text-bp-ink hover:text-white transition-colors min-h-[44px] shrink-0 rounded-sm ${FOCUS_RING}`}
          >
            <span className="inline-block w-1.5 h-6 bg-bp-gold" aria-hidden="true" />
            <span className="font-display text-2xl font-bold uppercase tracking-wide whitespace-nowrap">
              ChassisCode
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-6">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`font-display text-base uppercase tracking-wider py-2 min-h-[44px] inline-flex items-center whitespace-nowrap border-b-2 transition-colors rounded-sm ${FOCUS_RING} ${
                    active
                      ? 'border-bp-gold text-bp-ink'
                      : 'border-transparent text-bp-muted hover:text-bp-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={handleSubmit} className="hidden sm:flex items-center gap-2" role="search">
            <label htmlFor="chassis-jump" className="sr-only">
              Jump by chassis code
            </label>
            <div className="relative w-52 lg:w-56">
              <Search
                className="w-4 h-4 text-bp-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={jumpInputRef}
                id="chassis-jump"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Code (BNR-34)"
                className={`w-full min-h-[44px] pl-9 pr-9 bg-bp-panel border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted font-mono-telemetry ${FOCUS_RING}`}
              />
              {!codeInput && (
                <kbd
                  aria-hidden="true"
                  className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[11px] font-mono-telemetry text-bp-muted bg-bp-ground border border-bp-line rounded-sm pointer-events-none"
                >
                  /
                </kbd>
              )}
            </div>
            <button
              type="submit"
              aria-label="Go to chassis code"
              className={`min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center bg-bp-panel border border-bp-line-control hover:border-bp-gold text-bp-ink rounded-sm transition-colors cursor-pointer ${FOCUS_RING}`}
            >
              <ArrowRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-bp-panel border border-bp-line-control hover:border-bp-gold text-bp-ink rounded-sm transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            {menuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <Motion.div
            id="mobile-nav-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="md:hidden overflow-hidden border-t border-bp-line bg-bp-panel"
          >
            <div className="px-4 py-4 space-y-4">
              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`font-display text-lg uppercase tracking-wider px-3 py-2 min-h-[44px] inline-flex items-center whitespace-nowrap border-l-2 rounded-sm ${FOCUS_RING} ${
                        active
                          ? 'border-bp-gold bg-bp-panel-elevated text-bp-ink'
                          : 'border-transparent text-bp-muted hover:text-bp-ink'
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
                    className="w-4 h-4 text-bp-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="chassis-jump-mobile"
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Code (BNR-34)"
                    className={`w-full min-h-[44px] pl-9 pr-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted font-mono-telemetry ${FOCUS_RING}`}
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Go to chassis code"
                  className={`min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center bg-bp-ground border border-bp-line-control hover:border-bp-gold text-bp-ink rounded-sm transition-colors cursor-pointer ${FOCUS_RING}`}
                >
                  <ArrowRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                </button>
              </form>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
