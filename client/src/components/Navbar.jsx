import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';

export default function Navbar() {
  const [codeInput, setCodeInput] = useState('');
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (!cleaned) return;
    navigate(`/c/${encodeURIComponent(cleaned)}`);
    setCodeInput('');
  }

  return (
    <header className="border-b border-[#252A34] bg-[#08090B]/95 sticky top-0 z-30 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#F3F4F6] hover:text-white transition-colors min-h-[44px]"
          >
            <span className="inline-block w-1.5 h-6 bg-[#E11D2E]" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight">ChassisCode</span>
          </Link>
          <nav aria-label="Primary navigation" className="flex items-center gap-4 text-sm">
            <Link
              to="/"
              className="text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors py-2 min-h-[44px] inline-flex items-center"
            >
              Vehicles
            </Link>
            <Link
              to="/compare"
              className="text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors py-2 min-h-[44px] inline-flex items-center"
            >
              Compare
            </Link>
          </nav>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full sm:w-auto" role="search">
          <label htmlFor="chassis-jump" className="sr-only">
            Jump by chassis code
          </label>
          <div className="relative flex-1 sm:w-56">
            <Search
              className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="chassis-jump"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Jump by code (e.g. BNR-34)"
              className="w-full min-h-[44px] pl-9 pr-3 bg-[#111318] border border-[#252A34] rounded text-sm text-[#F3F4F6] placeholder:text-[#9CA3AF] font-mono-telemetry"
            />
          </div>
          <button
            type="submit"
            aria-label="Go to chassis code"
            className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center bg-[#111318] border border-[#252A34] hover:border-[#E11D2E] text-[#F3F4F6] rounded transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </header>
  );
}
