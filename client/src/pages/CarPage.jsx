import { useEffect, useId, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Cog,
  Copy,
  Database,
  GitBranch,
  Info,
  RotateCcw,
  Share2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { addGarageItem, getCarByPath, getMyGarage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import SpecRow from '../components/SpecRow.jsx';
import SourceBadge from '../components/SourceBadge.jsx';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import DimensionOverlay from '../components/DimensionOverlay.jsx';
import { useGsapReveal } from '../hooks/useGsapReveal.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

function hasFieldValue(field) {
  return Boolean(field && field.value !== null && field.value !== undefined);
}

function CarPageSkeleton() {
  return (
    <div className="space-y-8 animate-pulse motion-reduce:animate-none" role="status" aria-busy="true">
      <span className="sr-only">Loading vehicle dossier...</span>

      <div className="flex items-center justify-between gap-3">
        <div className="h-11 w-32 rounded-sm bg-bp-panel border border-bp-line" />
        <div className="flex items-center gap-2">
          <div className="h-11 w-28 rounded-sm bg-bp-panel border border-bp-line" />
          <div className="h-11 w-36 rounded-sm bg-bp-panel border border-bp-line" />
        </div>
      </div>

      {/* Hero skeleton */}
      <div className="bg-bp-panel border border-bp-line rounded-sm p-5 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="h-5 w-64 rounded-sm bg-bp-panel-elevated" />
            <div className="h-12 w-3/4 max-w-lg rounded-sm bg-bp-panel-elevated" />
            <div className="h-4 w-48 rounded-sm bg-bp-panel-elevated" />
          </div>
          <div className="h-24 w-44 rounded-sm bg-bp-ground border border-bp-line border-l-4 border-l-bp-gold/60 shrink-0" />
        </div>
      </div>

      {/* Media + Specs skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[16/10] w-full rounded-sm bg-bp-panel border border-bp-line" />
          <div className="h-32 w-full rounded-sm bg-bp-panel border border-bp-line" />
          <div className="h-64 w-full rounded-sm bg-bp-panel border border-bp-line" />
        </div>

        <div className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
          <div className="h-7 w-40 rounded-sm bg-bp-panel-elevated" />
          <div className="space-y-3 pt-2">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-3 border-b border-bp-line/60 last:border-b-0"
              >
                <div className="h-4 w-28 rounded-sm bg-bp-panel-elevated" />
                <div className="h-5 w-32 rounded-sm bg-bp-panel-elevated" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CarPage() {
  const { make, model, generation } = useParams();
  const { token, user } = useAuth();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedChassis, setCopiedChassis] = useState(false);
  const [inGarage, setInGarage] = useState(false);
  const [savingGarage, setSavingGarage] = useState(false);
  const [garageMessage, setGarageMessage] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const containerRef = useRef(null);
  const shareTimerRef = useRef(null);
  const chassisTimerRef = useRef(null);
  const tabRefs = useRef([]);
  const galleryId = useId();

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
  }, [make, model, generation, retryCount]);

  const metaCar = payload?.car;
  const metaPhoto = (metaCar?.photos || []).find(
    (p) => p && (!p.verificationStatus || p.verificationStatus === 'verified')
  );
  const metaJsonLd = metaCar
    ? {
        '@context': 'https://schema.org',
        '@type': 'Car',
        name: `${metaCar.make} ${metaCar.model} ${metaCar.generation}`,
        manufacturer: { '@type': 'Organization', name: metaCar.make },
        model: metaCar.model,
        bodyType: metaCar.bodyType,
        ...(metaCar.years?.start ? { modelDate: String(metaCar.years.start) } : {}),
        ...(metaPhoto?.url ? { image: metaPhoto.url } : {}),
        ...(metaCar.drivetrain?.value ? { driveWheelConfiguration: metaCar.drivetrain.value } : {}),
      }
    : null;

  usePageMeta({
    title: metaCar
      ? `${metaCar.make} ${metaCar.model} ${metaCar.generation}${metaCar.primaryChassisCode ? ` (${metaCar.primaryChassisCode})` : ''} — ChassisCode`
      : loading
        ? 'Loading Vehicle Dossier — ChassisCode'
        : 'Vehicle Not Found — ChassisCode',
    description: metaCar
      ? `Source-verified specifications, chassis code${metaCar.primaryChassisCode ? ` (${metaCar.primaryChassisCode})` : ''}, dimensions, and engine links for the ${metaCar.make} ${metaCar.model} ${metaCar.generation}.`
      : 'Inspect source-verified vehicle specifications and chassis codes on ChassisCode.',
    canonicalPath: metaCar
      ? `/cars/${metaCar.makeSlug}/${metaCar.modelSlug}/${metaCar.generationSlug}`
      : '',
    image: metaPhoto?.url || '',
    type: 'article',
    jsonLd: metaJsonLd,
  });

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      if (chassisTimerRef.current) clearTimeout(chassisTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const slug = payload?.car?.slug;
    if (!token || !user || !slug) {
      setInGarage(false);
      return undefined;
    }
    let active = true;
    getMyGarage(token)
      .then((data) => {
        if (!active) return;
        const found = (data.items || []).some((item) => item.carSlug === slug);
        setInGarage(found);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, user, payload?.car?.slug]);

  async function handleSaveToGarage() {
    const slug = payload?.car?.slug;
    if (!token || !slug || savingGarage || inGarage) return;
    setSavingGarage(true);
    setGarageMessage('');
    try {
      await addGarageItem(token, { carSlug: slug, status: 'saved' });
      setInGarage(true);
      setGarageMessage('Saved to My Garage.');
    } catch (err) {
      if (err.status === 409) {
        setInGarage(true);
      } else {
        setGarageMessage(err.message || 'Could not save to garage');
      }
    } finally {
      setSavingGarage(false);
    }
  }

  function handleShare() {
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setCopiedShare(true);
        if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
        shareTimerRef.current = setTimeout(() => setCopiedShare(false), 2000);
      })
      .catch(() => {});
  }

  function handleCopyChassisCode(code) {
    if (!code || !navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedChassis(true);
        if (chassisTimerRef.current) clearTimeout(chassisTimerRef.current);
        chassisTimerRef.current = setTimeout(() => setCopiedChassis(false), 2000);
      })
      .catch(() => {});
  }

  if (loading) {
    return <CarPageSkeleton />;
  }

  if (error || !payload?.car) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className={`inline-flex items-center gap-2 text-sm text-bp-muted hover:text-bp-ink min-h-[44px] rounded-sm ${FOCUS_RING}`}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to vehicles
        </Link>
        <div className="p-6 rounded-sm bg-bp-panel border border-bp-line space-y-4">
          <div>
            <h1 className="text-2xl font-bold uppercase text-bp-ink">Vehicle not found</h1>
            <p className="text-sm text-bp-muted mt-1">{error || 'Unable to load this vehicle record.'}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry uppercase text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
          >
            <RotateCcw className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            <span>Retry</span>
          </button>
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
  const safePhotoIndex =
    activePhotoIndex < verifiedPhotos.length ? activePhotoIndex : 0;
  const selectedPhoto = verifiedPhotos[safePhotoIndex] || null;
  const recordPlateMeta = {
    title: `${car.make} ${car.model}`,
    subtitle: car.variant || car.generation,
    code: car.primaryChassisCode || car.generation,
    yearLabel,
    bodyType: car.bodyType,
    catalogId: car.importSource?.externalId || car.slug,
  };

  const specGroups = [
    {
      id: 'powertrain',
      title: 'Powertrain',
      rows: [
        { label: 'Power', field: car.specs?.power },
        { label: 'Torque', field: car.specs?.torque },
        { label: 'Drivetrain', field: car.drivetrain },
        { label: 'Transmission', field: car.transmission },
        ...(isEv
          ? [
              { label: 'Battery Capacity', field: car.specs?.batteryKwh },
              { label: 'Charging Architecture', field: car.specs?.chargingArchitecture },
            ]
          : []),
      ],
    },
    {
      id: 'performance',
      title: 'Performance & Weight',
      rows: [
        { label: 'Curb Weight', field: car.specs?.weightKg },
        { label: '0–100 km/h', field: car.specs?.zeroTo100Sec },
        { label: 'Top Speed', field: car.specs?.topSpeedKmh },
      ],
    },
    {
      id: 'dimensions',
      title: 'Dimensions',
      rows: [
        { label: 'Wheelbase', field: car.specs?.wheelbaseMm },
        { label: 'Length', field: car.specs?.lengthMm },
        { label: 'Width', field: car.specs?.widthMm },
        { label: 'Height', field: car.specs?.heightMm },
      ],
    },
  ];

  const allSpecRows = specGroups.flatMap((group) => group.rows);
  const verifiedSpecCount = allSpecRows.filter((row) => hasFieldValue(row.field)).length;

  function handleGalleryKeyDown(e, index) {
    if (verifiedPhotos.length <= 1) return;
    let nextIndex = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % verifiedPhotos.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + verifiedPhotos.length) % verifiedPhotos.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = verifiedPhotos.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      setActivePhotoIndex(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div ref={containerRef} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className={`inline-flex items-center gap-2 text-sm text-bp-muted hover:text-bp-ink min-h-[44px] rounded-sm ${FOCUS_RING}`}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All vehicles</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/family-tree?make=${encodeURIComponent(car.make)}&node=car:${encodeURIComponent(car.slug)}`}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
          >
            <GitBranch className="w-4 h-4 text-bp-mint" aria-hidden="true" />
            <span>Family Tree</span>
          </Link>

          <Link
            to={`/compare?cars=${encodeURIComponent(car.slug)}`}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
          >
            <ArrowLeftRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            <span>Compare</span>
          </Link>

          {!user ? (
            <Link
              to="/garage"
              className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
            >
              <Bookmark className="w-4 h-4 text-bp-gold" aria-hidden="true" />
              <span>Save to Garage</span>
            </Link>
          ) : inGarage ? (
            <Link
              to="/garage"
              className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel-elevated border border-bp-mint text-xs font-mono-telemetry text-bp-mint hover:bg-bp-panel transition-colors ${FOCUS_RING}`}
            >
              <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
              <span>In My Garage</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={savingGarage}
              onClick={handleSaveToGarage}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer disabled:opacity-60 transition-colors ${FOCUS_RING}`}
            >
              <Bookmark className="w-4 h-4 text-bp-gold" aria-hidden="true" />
              <span>{savingGarage ? 'Saving...' : 'Save to Garage'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-ink text-xs font-mono-telemetry text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
          >
            {copiedShare ? (
              <>
                <Check className="w-4 h-4 text-bp-mint" aria-hidden="true" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-bp-muted" aria-hidden="true" />
                <span>Copy share link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Polite live region for copy & garage actions */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {garageMessage
          ? garageMessage
          : copiedShare
            ? 'Share link copied to clipboard.'
            : copiedChassis && car.primaryChassisCode
              ? `Chassis code ${car.primaryChassisCode} copied to clipboard.`
            : ''}
      </div>

      {/* Signature Name + Chassis Code Plate */}
      <section
        data-reveal="hero"
        aria-label="Vehicle identification plate"
        className="bg-bp-panel border border-bp-line rounded-sm p-5 sm:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-telemetry">
              {isVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-bp-mint/50 bg-bp-mint/10 text-bp-mint">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Verified entry
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-bp-gold/50 bg-bp-gold/10 text-bp-gold">
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  Basic entry
                </span>
              )}
              <span className="text-bp-muted">{yearLabel}</span>
              <span className="text-bp-line" aria-hidden="true">|</span>
              <span className="text-bp-muted">{car.bodyType}</span>
              <span className="text-bp-line" aria-hidden="true">|</span>
              <span className="text-bp-muted">{powertrainDisplay}</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-bold uppercase text-bp-ink leading-[1.02]">
              {car.make} {car.model}{' '}
              <span className="text-bp-muted font-semibold">{car.generation}</span>
            </h1>

            {car.variant && <p className="text-sm sm:text-base text-bp-muted">{car.variant}</p>}
          </div>

          {car.primaryChassisCode && (
            <button
              type="button"
              onClick={() => handleCopyChassisCode(car.primaryChassisCode)}
              aria-label={`Copy chassis code ${car.primaryChassisCode}`}
              className={`shrink-0 text-left bg-bp-ground border border-bp-line-control hover:border-bp-gold rounded-sm px-4 py-3 border-l-4 border-l-bp-gold cursor-pointer transition-colors group ${FOCUS_RING}`}
            >
              <span className="flex items-center justify-between gap-3 text-xs font-mono-telemetry uppercase tracking-wider text-bp-muted">
                <span>Chassis Code</span>
                {copiedChassis ? (
                  <span className="inline-flex items-center gap-1 text-bp-mint">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </span>
                ) : (
                  <Copy
                    className="w-3.5 h-3.5 text-bp-muted group-hover:text-bp-gold transition-colors"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="block text-2xl sm:text-3xl font-bold font-mono-telemetry text-bp-ink tracking-wide mt-0.5">
                {car.primaryChassisCode}
              </span>
              <span className="block text-xs font-mono-telemetry text-bp-muted mt-0.5">
                /c/{car.primaryChassisCode.toLowerCase()}
              </span>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div
              id={`${galleryId}-panel`}
              role={verifiedPhotos.length > 1 ? 'tabpanel' : undefined}
              aria-labelledby={
                verifiedPhotos.length > 1 ? `${galleryId}-tab-${safePhotoIndex}` : undefined
              }
            >
              <AnimatePresence mode="wait" initial={false}>
                <Motion.div
                  key={selectedPhoto?.url || `plate-${car.slug}`}
                  initial={{ opacity: 0.25 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <LicensedPhoto
                    photo={selectedPhoto}
                    priority
                    showCategoryBadge={Boolean(selectedPhoto)}
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    record={recordPlateMeta}
                  />
                </Motion.div>
              </AnimatePresence>
            </div>

            {verifiedPhotos.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Verified vehicle photographs"
              >
                {verifiedPhotos.map((photo, idx) => {
                  const isActive = idx === safePhotoIndex;
                  return (
                    <button
                      key={`${photo.url}-${idx}`}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      id={`${galleryId}-tab-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`${galleryId}-panel`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setActivePhotoIndex(idx)}
                      onKeyDown={(e) => handleGalleryKeyDown(e, idx)}
                      className={`inline-flex items-center gap-2 min-h-[44px] pl-1.5 pr-3 py-1 rounded-sm border text-xs font-mono-telemetry uppercase cursor-pointer transition-colors ${FOCUS_RING} ${
                        isActive
                          ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                          : 'bg-bp-panel border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                      }`}
                    >
                      <span className="w-12 aspect-[16/10] rounded-xs overflow-hidden bg-bp-ground border border-bp-line shrink-0">
                        <img
                          src={photo.url}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </span>
                      <span>
                        {String(idx + 1).padStart(2, '0')} · {photo.category || 'Photo'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!isVerified && (
            <section
              aria-label="Basic catalog provenance"
              className="bg-bp-panel border border-bp-line rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-bold uppercase text-bp-ink inline-flex items-center gap-2">
                  <Database className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                  <span>Basic Catalog Entry</span>
                </h2>
                <p className="text-xs text-bp-muted">
                  Imported from open catalog data ({car.importSource?.provider || 'external catalog'}). Individual
                  specifications remain marked as <span className="font-mono-telemetry text-bp-ink">Not verified</span> until
                  sourced.
                </p>
                {car.importSource?.externalId && (
                  <p className="text-xs font-mono-telemetry text-bp-muted">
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
            <section className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-2">
              <h2 className="text-base font-bold uppercase text-bp-ink inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                <span>Market &amp; Model-Year Notes</span>
              </h2>
              <ul className="space-y-1.5 text-sm text-bp-muted">
                {car.marketNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Powertrain / Engine Link Panel */}
          <section className="bg-bp-panel border border-bp-line rounded-sm p-5">
            <h2 className="text-xl font-bold uppercase text-bp-ink mb-3">Engine &amp; Powertrain</h2>

            {engine ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-sm bg-bp-ground border border-bp-line">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cog className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                    <span className="font-mono-telemetry text-lg font-bold text-bp-ink">
                      {engine.code}
                    </span>
                  </div>
                  <p className="text-sm text-bp-muted">{engine.name}</p>
                  <p className="text-xs font-mono-telemetry text-bp-muted">
                    {engine.configuration}
                    {engine.displacementCc?.value ? ` · ${engine.displacementCc.value.toLocaleString()} cc` : ''}
                  </p>
                </div>

                <Link
                  to={`/engines/${engine.normalizedCode}`}
                  className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-line-control hover:border-bp-gold text-sm font-medium text-bp-ink transition-colors shrink-0 ${FOCUS_RING}`}
                >
                  Open engine page
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded-sm bg-bp-ground border border-bp-line space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-bp-ink">
                  {isEv ? (
                    <Zap className="w-4 h-4 text-bp-mint" aria-hidden="true" />
                  ) : (
                    <Cog className="w-4 h-4 text-bp-muted" aria-hidden="true" />
                  )}
                  <span>
                    {isEv
                      ? 'No internal combustion engine (Battery Electric Vehicle)'
                      : 'Engine not verified yet'}
                  </span>
                </div>
                <p className="text-xs text-bp-muted">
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
          className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5"
        >
          <div className="pb-3 mb-4 border-b border-bp-line space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold uppercase text-bp-ink">Specifications</h2>
              <span className="px-2 py-0.5 rounded-sm bg-bp-ground border border-bp-line text-xs font-mono-telemetry text-bp-mint">
                {verifiedSpecCount} of {allSpecRows.length} specs verified
              </span>
            </div>
            <p className="text-xs text-bp-muted">
              Select any source label to inspect publisher, market, and original URL.
            </p>
          </div>

          <div className="space-y-6">
            {specGroups.map((group) => (
              <div key={group.id}>
                <h3 className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold pb-2 border-b border-bp-line/70">
                  {group.title}
                </h3>
                <dl>
                  {group.rows.map((row) => (
                    <SpecRow
                      key={row.label}
                      label={row.label}
                      field={row.field}
                      sources={sources}
                    />
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
