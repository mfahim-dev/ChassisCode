import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { resolveChassisCode } from '../api/client.js';

export default function CodeRedirectPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    resolveChassisCode(code)
      .then((data) => {
        if (active && data.redirectPath) {
          navigate(data.redirectPath, { replace: true });
        }
      })
      .catch((err) => {
        if (active) setError(err.message || `No vehicle matched code "${code}"`);
      });
    return () => {
      active = false;
    };
  }, [code, navigate]);

  if (!error) {
    return (
      <p className="text-sm font-mono-telemetry text-[#9CA3AF]" role="status">
        Resolving chassis code <span className="text-[#F3F4F6]">{code}</span>...
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] min-h-[44px]">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to vehicles</span>
      </Link>
      <div className="p-6 rounded bg-[#111318] border border-[#252A34] space-y-2">
        <h1 className="text-xl font-bold text-[#F3F4F6]">Chassis code not found</h1>
        <p className="text-sm text-[#9CA3AF]">{error}</p>
        <p className="text-xs font-mono-telemetry text-[#9CA3AF]">
          Try: <Link to="/c/bnr34" className="text-[#F3F4F6] underline">BNR34</Link>,{' '}
          <Link to="/c/e210" className="text-[#F3F4F6] underline">E210</Link>, or{' '}
          <Link to="/c/ne" className="text-[#F3F4F6] underline">NE</Link>.
        </p>
      </div>
    </div>
  );
}
