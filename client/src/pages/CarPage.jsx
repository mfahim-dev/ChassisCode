import { useEffect, useRef, useState } from 'react';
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
import DimensionOverlay from '../components/DimensionOverlay.jsx';
import { useGsapReveal } from '../hooks/useGsapReveal.js';

export default function CarPage() {
  const { make, model, generation } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const containerRef = useRef(null);
  useGsapReveal(containerRef, [payload?.car?.slug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActivePhotoIndex(0);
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
      <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
        Loading vehicle dossier...
      </p>
    );
  }

  if (error || !payload?.car) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#B7CCE3] hover:text-[#F4F8FC] min-h-[44px]">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to vehicles
        </Link>
        <div className="p-6 rounded-sm bg-[#0F3A66] border border-[#3D6A99]">
          <h1 className="text-2xl font-bold uppercase text-[#F4F8FC]">Vehicle not found</h1>
          <p className="text-sm text-[#B7CCE3] mt-1">{error}</p>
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
  const verifiedPhotos = (car.photos || []).filter(
    (p) => p?.url && (!p.verificationStatus || p.verificationStatus === 'verified')
  );
  const selectedPhoto = verifiedPhotos[activePhotoIndex] || verifiedPhotos[0] || null;
  const recordPlateMeta = {
    title: `${car.make} ${car.model}`,
    subtitle: car.variant || car.generation,
    code: car.primaryChassisCode || car.generation,
    yearLabel,
    bodyType: car.bodyType,
    catalogId: car.importSource?.externalId || car.slug,
  };

  return (
    <div ref={containerRef} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#B7CCE3] hover:text-[#F4F8FC] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All vehicles</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/compare?cars=${encodeURIComponent(car.slug)},${encodeURIComponent(
              car.slug === 'toyota-corolla-e210' ? 'nissan-skyline-r34' : 'toyota-corolla-e210'
            )}`}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#FFD23F] text-xs font-mono-telemetry text-[#F4F8FC]"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
            <span>Compare</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#7EE2B8]" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
                <span>Copy share link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Signature Name + Chassis Code Plate */}
      <section
        data-reveal="hero"
        aria-label="Vehicle identification plate"
        className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 sm:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-telemetry">
              {isVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#7EE2B8]/50 bg-[#7EE2B8]/10 text-[#7EE2B8]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Verified entry
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#FFD23F]/50 bg-[#FFD23F]/10 text-[#FFD23F]">
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  Basic entry
                </span>
              )}
              <span className="text-[#B7CCE3]">{yearLabel}</span>
              <span className="text-[#3D6A99]" aria-hidden="true">|</span>
              <span className="text-[#B7CCE3]">{car.bodyType}</span>
              <span className="text-[#3D6A99]" aria-hidden="true">|</span>
              <span className="text-[#B7CCE3]">{powertrainDisplay}</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-bold uppercase text-[#F4F8FC] leading-[1.02]">
              {car.make} {car.model}{' '}
              <span className="text-[#B7CCE3] font-semibold">{car.generation}</span>
            </h1>

            {car.variant && <p className="text-sm sm:text-base text-[#B7CCE3]">{car.variant}</p>}
          </div>

          {car.primaryChassisCode && (
            <div className="shrink-0 bg-[#0B2F55] border border-[#3D6A99] rounded-sm px-4 py-3 border-l-4 border-l-[#FFD23F]">
              <span className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]">
                Chassis Code
              </span>
              <span className="block text-2xl sm:text-3xl font-bold font-mono-telemetry text-[#F4F8FC] tracking-wide">
                {car.primaryChassisCode}
              </span>
              <span className="block text-[11px] font-mono-telemetry text-[#B7CCE3] mt-0.5">
                /c/{car.primaryChassisCode.toLowerCase()}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <LicensedPhoto
              photo={selectedPhoto}
              priority
              showCategoryBadge={Boolean(selectedPhoto)}
              sizes="(max-width: 1024px) 100vw, 58vw"
              record={recordPlateMeta}
            />

            {verifiedPhotos.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Verified vehicle photographs"
              >
                {verifiedPhotos.map((photo, idx) => {
                  const isActive = idx === activePhotoIndex;
                  return (
                    <button
                      key={`${photo.url}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-sm border text-xs font-mono-telemetry uppercase cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                          : 'bg-[#0F3A66] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC] hover:border-[#F4F8FC]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')} · {photo.category || 'Photo'}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!isVerified && (
            <section
              aria-label="Basic catalog provenance"
              className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-bold uppercase text-[#F4F8FC] inline-flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                  <span>Basic Catalog Entry</span>
                </h2>
                <p className="text-xs text-[#B7CCE3]">
                  Imported from open catalog data ({car.importSource?.provider || 'external catalog'}). Individual
                  specifications remain marked as <span className="font-mono-telemetry text-[#F4F8FC]">Not verified</span> until
                  sourced.
                </p>
                {car.importSource?.externalId && (
                  <p className="text-[11px] font-mono-telemetry text-[#B7CCE3]">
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
            <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-2">
              <h2 className="text-base font-bold uppercase text-[#F4F8FC] inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                <span>Market &amp; Model-Year Notes</span>
              </h2>
              <ul className="space-y-1.5 text-sm text-[#B7CCE3]">
                {car.marketNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Powertrain / Engine Link Panel */}
          <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5">
            <h2 className="text-xl font-bold uppercase text-[#F4F8FC] mb-3">Engine &amp; Powertrain</h2>

            {engine ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-sm bg-[#0B2F55] border border-[#3D6A99]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cog className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                    <span className="font-mono-telemetry text-lg font-bold text-[#F4F8FC]">
                      {engine.code}
                    </span>
                  </div>
                  <p className="text-sm text-[#B7CCE3]">{engine.name}</p>
                  <p className="text-xs font-mono-telemetry text-[#B7CCE3]">
                    {engine.configuration}
                    {engine.displacementCc?.value ? ` · ${engine.displacementCc.value.toLocaleString()} cc` : ''}
                  </p>
                </div>

                <Link
                  to={`/engines/${engine.normalizedCode}`}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-[#14477A] border border-[#3D6A99] hover:border-[#FFD23F] text-sm font-medium text-[#F4F8FC] transition-colors shrink-0"
                >
                  Open engine page
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-[#F4F8FC]">
                  {isEv ? (
                    <Zap className="w-4 h-4 text-[#7EE2B8]" aria-hidden="true" />
                  ) : (
                    <Cog className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
                  )}
                  <span>
                    {isEv
                      ? 'No internal combustion engine (Battery Electric Vehicle)'
                      : 'Engine not verified yet'}
                  </span>
                </div>
                <p className="text-xs text-[#B7CCE3]">
                  {isEv
                    ? 'This vehicle uses an electric traction motor and high-voltage battery pack rather than an ICE engine block. See sourced electric motor and battery specifications alongside.'
                    : 'No verified engine link has been recorded for this generation.'}
                </p>
              </div>
            )}
          </section>

          {/* Verified Dimension Envelope */}
          <DimensionOverlay cars={[car]} title="Verified Dimension Envelope" />
        </div>

        {/* Sourced Specifications Panel */}
        <section
          aria-label="Vehicle specifications"
          className="lg:col-span-5 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5"
        >
          <div className="pb-3 mb-2 border-b border-[#3D6A99]">
            <h2 className="text-xl font-bold uppercase text-[#F4F8FC]">Specifications</h2>
            <p className="text-xs text-[#B7CCE3] mt-0.5">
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
