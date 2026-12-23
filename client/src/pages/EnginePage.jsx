import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getEngineByCode } from '../api/client.js';
import SpecRow from '../components/SpecRow.jsx';

export default function EnginePage() {
  const { code } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getEngineByCode(code)
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Engine not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  if (loading) {
    return (
      <p className="text-sm font-mono-telemetry text-[#9CA3AF]" role="status">
        Loading engine specifications...
      </p>
    );
  }

  if (error || !payload?.engine) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] min-h-[44px]">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to vehicles</span>
        </Link>
        <div className="p-6 rounded bg-[#111318] border border-[#252A34]">
          <h1 className="text-xl font-bold">Engine not found</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">{error}</p>
        </div>
      </div>
    );
  }

  const { engine, cars, sources } = payload;

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] min-h-[44px]">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>All vehicles</span>
      </Link>

      <section className="bg-[#111318] border border-[#252A34] rounded-md p-5 sm:p-7 border-l-4 border-l-[#E11D2E]">
        <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#9CA3AF]">
          Engine Record · {engine.maker}
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold font-mono-telemetry text-[#F3F4F6] mt-1">
          {engine.code}
        </h1>
        <p className="text-base text-[#9CA3AF] mt-2">{engine.name}</p>
        {engine.notes && <p className="text-sm text-[#9CA3AF] mt-2 max-w-2xl">{engine.notes}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-[#111318] border border-[#252A34] rounded-md p-5">
          <h2 className="text-lg font-semibold text-[#F3F4F6] pb-3 mb-2 border-b border-[#252A34]">
            Engine Specifications
          </h2>
          <dl>
            <div className="py-3.5 border-b border-[#252A34] flex items-center justify-between gap-2">
              <dt className="text-sm text-[#9CA3AF]">Configuration</dt>
              <dd className="font-mono-telemetry text-sm sm:text-base text-[#F3F4F6]">{engine.configuration}</dd>
            </div>
            <SpecRow label="Displacement" field={engine.displacementCc} sources={sources} />
            <SpecRow label="Aspiration" field={engine.aspiration} sources={sources} />
            <SpecRow label="Rated Output" field={engine.power} sources={sources} />
            <SpecRow label="Rated Torque" field={engine.torque} sources={sources} />
            <SpecRow label="Compression Ratio" field={engine.compressionRatio} sources={sources} />
            <SpecRow label="Redline" field={engine.redlineRpm} sources={sources} />
          </dl>
        </section>

        <section className="lg:col-span-5 bg-[#111318] border border-[#252A34] rounded-md p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[#F3F4F6]">Vehicles Using {engine.code}</h2>
          {cars.length === 0 ? (
            <p className="text-sm text-[#9CA3AF]">No linked vehicles recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {cars.map((car) => (
                <li key={car.slug}>
                  <Link
                    to={`/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`}
                    className="flex items-center justify-between gap-3 p-3.5 rounded bg-[#08090B] border border-[#252A34] hover:border-[#E11D2E] transition-colors"
                  >
                    <div>
                      <p className="font-medium text-[#F3F4F6]">
                        {car.make} {car.model} {car.generation}
                      </p>
                      <p className="text-xs font-mono-telemetry text-[#9CA3AF]">
                        {car.primaryChassisCode ? `${car.primaryChassisCode} · ` : ''}
                        {car.years.start}–{car.years.end || 'Present'}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#E11D2E] shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
