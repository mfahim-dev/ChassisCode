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
      <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
        Resolving chassis code <span className="text-[#F4F8FC]">{code}</span>...
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#B7CCE3] hover:text-[#F4F8FC] min-h-[44px]">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to vehicles</span>
      </Link>
      <div className="p-6 rounded-sm bg-[#0F3A66] border border-[#3D6A99] space-y-2">
        <h1 className="text-2xl font-bold uppercase text-[#F4F8FC]">Chassis code not found</h1>
        <p className="text-sm text-[#B7CCE3]">{error}</p>
        <p className="text-xs font-mono-telemetry text-[#B7CCE3]">
          Try: <Link to="/c/bnr34" className="text-[#F4F8FC] underline decoration-[#FFD23F] underline-offset-4">BNR34</Link>,{' '}
          <Link to="/c/e210" className="text-[#F4F8FC] underline decoration-[#FFD23F] underline-offset-4">E210</Link>, or{' '}
          <Link to="/c/ne" className="text-[#F4F8FC] underline decoration-[#FFD23F] underline-offset-4">NE</Link>.
        </p>
      </div>
    </div>
  );
}
