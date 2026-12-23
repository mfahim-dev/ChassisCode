import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Cog,
  Database,
  Info,
  Share2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { getCarByPath } from '../api/client.js';
import SpecRow from '../components/SpecRow.jsx';
import SourceBadge from '../components/SourceBadge.jsx';
import LicensedPhoto from '../components/LicensedPhoto.jsx';

export default function CarPage() {
  const { make, model, generation } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getCarByPath(make, model, generation)
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Vehicle not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [make, model, generation]);

  function handleShare() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <p className="text-sm font-mono-telemetry text-[#9CA3AF]" role="status">
        Loading vehicle record...
      </p>
    );
  }

  if (error || !payload?.car) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6]">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to vehicles
        </Link>
        <div className="p-6 rounded bg-[#111318] border border-[#252A34]">
          <h1 className="text-xl font-bold">Vehicle not found</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">{error}</p>
        </div>
      </div>
    );
  }

  const { car, engine, sources } = payload;
  const yearLabel =
    car.years.end && car.years.end === car.years.start
      ? `${car.years.start}`
      : `${car.years.start}–${car.years.end || 'Present'}`;
  const isEv = car.powertrainType === 'EV';
  const isVerified = car.level === 'verified';
  const importSourceId = car.importSource?.sourceId || '';
  const importSourceDoc = importSourceId ? sources?.[importSourceId] : null;
  const powertrainDisplay =
    car.powertrainType === 'Unknown' ? 'Powertrain not verified' : car.powertrainType;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All vehicles</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/compare?cars=${encodeURIComponent(car.slug)},${encodeURIComponent(
              car.slug === 'toyota-corolla-e210' ? 'nissan-skyline-r34' : 'toyota-corolla-e210'
            )}`}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded bg-[#111318] border border-[#252A34] hover:border-[#E11D2E] text-xs font-mono-telemetry text-[#F3F4F6]"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
            <span>Compare</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded bg-[#111318] border border-[#252A34] hover:border-[#F3F4F6] text-xs font-mono-telemetry text-[#F3F4F6] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
                <span>Copy share link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Signature Name + Chassis Code Plate */}
      <section
        aria-label="Vehicle identification plate"
        className="bg-[#111318] border border-[#252A34] rounded-md p-5 sm:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-telemetry">
              {isVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Verified entry
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  Basic entry
                </span>
              )}
              <span className="text-[#9CA3AF]">{yearLabel}</span>
              <span className="text-[#252A34]" aria-hidden="true">|</span>
              <span className="text-[#9CA3AF]">{car.bodyType}</span>
              <span className="text-[#252A34]" aria-hidden="true">|</span>
              <span className="text-[#9CA3AF]">{powertrainDisplay}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#F3F4F6] leading-tight">
              {car.make} {car.model}{' '}
              <span className="text-[#9CA3AF] font-medium">{car.generation}</span>
            </h1>

            {car.variant && <p className="text-sm sm:text-base text-[#9CA3AF]">{car.variant}</p>}
          </div>

          {car.primaryChassisCode && (
            <div className="shrink-0 bg-[#08090B] border border-[#252A34] rounded px-4 py-3 border-l-4 border-l-[#E11D2E]">
              <span className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#9CA3AF]">
                Chassis Code
              </span>
              <span className="block text-2xl sm:text-3xl font-bold font-mono-telemetry text-[#F3F4F6] tracking-wide">
                {car.primaryChassisCode}
              </span>
              <span className="block text-[11px] font-mono-telemetry text-[#9CA3AF] mt-0.5">
                /c/{car.primaryChassisCode.toLowerCase()}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <LicensedPhoto photo={car.photos?.[0]} priority />

          {!isVerified && (
            <section
              aria-label="Basic catalog provenance"
              className="bg-[#111318] border border-[#252A34] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[#F3F4F6] inline-flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>Basic Catalog Entry</span>
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  Imported from open catalog data ({car.importSource?.provider || 'external catalog'}). Individual
                  specifications remain marked as <span className="font-mono-telemetry text-[#F3F4F6]">Not verified</span> until
                  sourced.
                </p>
                {car.importSource?.externalId && (
                  <p className="text-[11px] font-mono-telemetry text-[#9CA3AF]">
                    Record ID: {car.importSource.externalId}
                  </p>
                )}
              </div>

              {importSourceDoc && (
                <div className="shrink-0">
                  <SourceBadge
                    field={{
                      value: car.importSource?.provider,
                      sourceId: importSourceId,
                      confidence: importSourceDoc.type || 'official',
                      market: car.region,
                      notes: importSourceDoc.notes,
                    }}
                    source={importSourceDoc}
                    fieldLabel="Catalog import record"
                  />
                </div>
              )}
            </section>
          )}

          {car.marketNotes?.length > 0 && (
            <section className="bg-[#111318] border border-[#252A34] rounded-md p-4 space-y-2">
              <h2 className="text-sm font-semibold text-[#F3F4F6] inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Market &amp; Model-Year Notes</span>
              </h2>
              <ul className="space-y-1.5 text-sm text-[#9CA3AF]">
                {car.marketNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Powertrain / Engine Link Panel */}
          <section className="bg-[#111318] border border-[#252A34] rounded-md p-5">
            <h2 className="text-lg font-semibold text-[#F3F4F6] mb-3">Engine &amp; Powertrain</h2>

            {engine ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded bg-[#08090B] border border-[#252A34]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cog className="w-4 h-4 text-[#E11D2E]" aria-hidden="true" />
                    <span className="font-mono-telemetry text-lg font-bold text-[#F3F4F6]">
                      {engine.code}
                    </span>
                  </div>
                  <p className="text-sm text-[#9CA3AF]">{engine.name}</p>
                  <p className="text-xs font-mono-telemetry text-[#9CA3AF]">
                    {engine.configuration}
                    {engine.displacementCc?.value ? ` · ${engine.displacementCc.value.toLocaleString()} cc` : ''}
                  </p>
                </div>

                <Link
                  to={`/engines/${engine.normalizedCode}`}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 rounded bg-[#181B22] border border-[#252A34] hover:border-[#E11D2E] text-sm font-medium text-[#F3F4F6] transition-colors shrink-0"
                >
                  Open engine page
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded bg-[#08090B] border border-[#252A34] space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-[#F3F4F6]">
                  {isEv ? (
                    <Zap className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                  ) : (
                    <Cog className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
                  )}
                  <span>
                    {isEv
                      ? 'No internal combustion engine (Battery Electric Vehicle)'
                      : 'Engine not verified yet'}
                  </span>
                </div>
                <p className="text-xs text-[#9CA3AF]">
                  {isEv
                    ? 'This vehicle uses an electric traction motor and high-voltage battery pack rather than an ICE engine block. See sourced electric motor and battery specifications alongside.'
                    : 'No verified engine link has been recorded for this generation.'}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sourced Specifications Panel */}
        <section
          aria-label="Vehicle specifications"
          className="lg:col-span-5 bg-[#111318] border border-[#252A34] rounded-md p-5"
        >
          <div className="pb-3 mb-2 border-b border-[#252A34]">
            <h2 className="text-lg font-semibold text-[#F3F4F6]">Specifications</h2>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Select any source label to inspect publisher, market, and original URL.
            </p>
          </div>

          <dl>
            <SpecRow label="Power" field={car.specs?.power} sources={sources} />
            <SpecRow label="Torque" field={car.specs?.torque} sources={sources} />
            <SpecRow label="Drivetrain" field={car.drivetrain} sources={sources} />
            <SpecRow label="Transmission" field={car.transmission} sources={sources} />
            {isEv && (
              <>
                <SpecRow label="Battery Capacity" field={car.specs?.batteryKwh} sources={sources} />
                <SpecRow label="Charging Architecture" field={car.specs?.chargingArchitecture} sources={sources} />
              </>
            )}
            <SpecRow label="Curb Weight" field={car.specs?.weightKg} sources={sources} />
            <SpecRow label="0–100 km/h" field={car.specs?.zeroTo100Sec} sources={sources} />
            <SpecRow label="Top Speed" field={car.specs?.topSpeedKmh} sources={sources} />
            <SpecRow label="Wheelbase" field={car.specs?.wheelbaseMm} sources={sources} />
            <SpecRow label="Length" field={car.specs?.lengthMm} sources={sources} />
            <SpecRow label="Width" field={car.specs?.widthMm} sources={sources} />
            <SpecRow label="Height" field={car.specs?.heightMm} sources={sources} />
          </dl>
        </section>
      </div>
    </div>
  );
}
