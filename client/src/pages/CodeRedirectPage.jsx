import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { resolveChassisCode } from '../api/client.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

export default function CodeRedirectPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setError('');

    resolveChassisCode(code)
      .then((data) => {
        if (!active) return;
        if (data?.redirectPath) {
          navigate(data.redirectPath, { replace: true });
        } else {
          setError(`No vehicle matched code "${code}".`);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || `No vehicle matched code "${code}".`);
      });

    return () => {
      active = false;
    };
  }, [code, navigate]);

  if (!error) {
    return (
      <p className="text-sm font-mono-telemetry text-bp-muted" role="status">
        Resolving chassis code <span className="text-bp-ink">{code}</span>...
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className={`inline-flex items-center gap-2 text-sm text-bp-muted hover:text-bp-ink min-h-[44px] rounded-sm ${FOCUS_RING}`}
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to vehicles</span>
      </Link>
      <div className="p-6 rounded-sm bg-bp-panel border border-bp-line space-y-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold uppercase text-bp-ink">Chassis code not found</h1>
          <p className="text-sm text-bp-muted">{error}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/?q=${encodeURIComponent(code)}`}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-gold text-sm font-mono-telemetry text-bp-ink hover:bg-bp-panel-elevated transition-colors ${FOCUS_RING}`}
          >
            <Search className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            <span>Search catalog for {code}</span>
          </Link>
        </div>

        <p className="text-xs font-mono-telemetry text-bp-muted">
          Try:{' '}
          <Link
            to="/c/bnr34"
            className={`text-bp-ink underline decoration-bp-gold underline-offset-4 hover:text-bp-gold rounded-sm ${FOCUS_RING}`}
          >
            BNR34
          </Link>
          ,{' '}
          <Link
            to="/c/e210"
            className={`text-bp-ink underline decoration-bp-gold underline-offset-4 hover:text-bp-gold rounded-sm ${FOCUS_RING}`}
          >
            E210
          </Link>
          , or{' '}
          <Link
            to="/c/ne"
            className={`text-bp-ink underline decoration-bp-gold underline-offset-4 hover:text-bp-gold rounded-sm ${FOCUS_RING}`}
          >
            NE
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
