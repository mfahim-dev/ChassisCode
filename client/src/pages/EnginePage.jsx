import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Sliders } from 'lucide-react';
import { getEngineByCode } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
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
      <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
        Loading engine specifications...
      </p>
    );
  }

  if (error || !payload?.engine) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#B7CCE3] hover:text-[#F4F8FC] min-h-[44px]">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to vehicles</span>
        </Link>
        <div className="p-6 rounded-sm bg-[#0F3A66] border border-[#3D6A99]">
          <h1 className="text-2xl font-bold uppercase text-[#F4F8FC]">Engine not found</h1>
          <p className="text-sm text-[#B7CCE3] mt-1">{error}</p>
        </div>
      </div>
    );
  }

  const { engine, cars, sources } = payload;
  const verifiedEnginePhotos = (engine.photos || []).filter(
    (p) => p?.url && (!p.verificationStatus || p.verificationStatus === 'verified')
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#B7CCE3] hover:text-[#F4F8FC] min-h-[44px]">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All vehicles</span>
        </Link>

        <Link
          to="/lab"
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#FFD23F] text-xs font-mono-telemetry text-[#F4F8FC]"
        >
          <Sliders className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
          <span>Open Engine Bench</span>
        </Link>
      </div>

      <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 sm:p-7 border-l-4 border-l-[#FFD23F]">
        <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
          Engine Record · {engine.maker}
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold font-mono-telemetry text-[#F4F8FC] mt-1">
          {engine.code}
        </h1>
        <p className="text-base text-[#B7CCE3] mt-2">{engine.name}</p>
        {engine.notes && <p className="text-sm text-[#B7CCE3] mt-2 max-w-2xl">{engine.notes}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {verifiedEnginePhotos.length > 0 && (
            <LicensedPhoto
              photo={verifiedEnginePhotos[0]}
              priority
              showCategoryBadge
              sizes="(max-width: 1024px) 100vw, 58vw"
            />
          )}

          <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5">
          <h2 className="text-xl font-bold uppercase text-[#F4F8FC] pb-3 mb-2 border-b border-[#3D6A99]">
            Engine Specifications
          </h2>
          <dl>
            <div className="py-3.5 border-b border-[#3D6A99] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <dt className="text-sm text-[#B7CCE3]">Configuration</dt>
              <dd className="font-mono-telemetry text-sm sm:text-base text-[#F4F8FC]">{engine.configuration}</dd>
            </div>
            <SpecRow label="Displacement" field={engine.displacementCc} sources={sources} />
            <SpecRow label="Aspiration" field={engine.aspiration} sources={sources} />
            <SpecRow label="Rated Output" field={engine.power} sources={sources} />
            <SpecRow label="Rated Torque" field={engine.torque} sources={sources} />
            <SpecRow label="Compression Ratio" field={engine.compressionRatio} sources={sources} />
            <SpecRow label="Redline" field={engine.redlineRpm} sources={sources} />
          </dl>
        </section>
        </div>

        <section className="lg:col-span-5 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4">
          <h2 className="text-xl font-bold uppercase text-[#F4F8FC]">Vehicles Using {engine.code}</h2>
          {cars.length === 0 ? (
            <p className="text-sm text-[#B7CCE3]">No linked vehicles recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {cars.map((car) => (
                <li key={car.slug}>
                  <Link
                    to={`/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] transition-colors"
                  >
                    <div>
                      <p className="font-medium text-[#F4F8FC]">
                        {car.make} {car.model} {car.generation}
                      </p>
                      <p className="text-xs font-mono-telemetry text-[#B7CCE3]">
                        {car.primaryChassisCode ? `${car.primaryChassisCode} · ` : ''}
                        {car.years.start}–{car.years.end || 'Present'}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#FFD23F] shrink-0" aria-hidden="true" />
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
