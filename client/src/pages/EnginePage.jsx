import { useEffect, useId, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  RotateCcw,
  Share2,
  Sliders,
} from 'lucide-react';
import { getEngineByCode } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import SpecRow from '../components/SpecRow.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

function EnginePageSkeleton() {
  return (
    <div className="space-y-8 animate-pulse motion-reduce:animate-none" role="status" aria-busy="true">
      <span className="sr-only">Loading engine specifications...</span>

      <div className="flex items-center justify-between gap-3">
        <div className="h-11 w-32 rounded-sm bg-bp-panel border border-bp-line" />
        <div className="flex items-center gap-2">
          <div className="h-11 w-40 rounded-sm bg-bp-panel border border-bp-line" />
          <div className="h-11 w-36 rounded-sm bg-bp-panel border border-bp-line" />
        </div>
      </div>

      {/* Hero skeleton */}
      <div className="bg-bp-panel border border-bp-line rounded-sm p-5 sm:p-7 border-l-4 border-l-bp-gold/60 space-y-3">
        <div className="h-4 w-44 rounded-sm bg-bp-panel-elevated" />
        <div className="h-12 w-56 rounded-sm bg-bp-panel-elevated" />
        <div className="h-5 w-72 rounded-sm bg-bp-panel-elevated" />
      </div>

      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[16/10] w-full rounded-sm bg-bp-panel border border-bp-line" />
          <div className="bg-bp-panel border border-bp-line rounded-sm p-5 space-y-3">
            <div className="h-7 w-48 rounded-sm bg-bp-panel-elevated" />
            {Array.from({ length: 6 }).map((_, idx) => (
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

        <div className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
          <div className="h-7 w-48 rounded-sm bg-bp-panel-elevated" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-16 rounded-sm bg-bp-ground border border-bp-line" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EnginePage() {
  const { code } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const shareTimerRef = useRef(null);
  const tabRefs = useRef([]);
  const galleryId = useId();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActivePhotoIndex(0);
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
  }, [code, retryCount]);

  const metaEngine = payload?.engine;
  const metaEnginePhoto = (metaEngine?.photos || []).find(
    (p) => p && (!p.verificationStatus || p.verificationStatus === 'verified')
  );
  usePageMeta({
    title: metaEngine
      ? `${metaEngine.code} (${metaEngine.manufacturer}) Engine — ChassisCode`
      : loading
        ? 'Loading Engine Specifications — ChassisCode'
        : 'Engine Not Found — ChassisCode',
    description: metaEngine
      ? `Sourced specifications, displacement, bore, stroke, and vehicle applications for the ${metaEngine.manufacturer} ${metaEngine.code} engine.`
      : 'Explore sourced automotive engine specifications and vehicle applications on ChassisCode.',
    canonicalPath: metaEngine ? `/engines/${encodeURIComponent(metaEngine.code)}` : '',
    image: metaEnginePhoto?.url || '',
    type: 'article',
  });

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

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

  if (loading) {
    return <EnginePageSkeleton />;
  }

  if (error || !payload?.engine) {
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
          <div>
            <h1 className="text-2xl font-bold uppercase text-bp-ink">Engine not found</h1>
            <p className="text-sm text-bp-muted mt-1">{error || 'Unable to load this engine record.'}</p>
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

  const { engine, cars = [], sources } = payload;
  const verifiedEnginePhotos = (engine.photos || []).filter(
    (p) => p?.url && (!p.verificationStatus || p.verificationStatus === 'verified')
  );
  const safePhotoIndex =
    activePhotoIndex < verifiedEnginePhotos.length ? activePhotoIndex : 0;
  const selectedPhoto = verifiedEnginePhotos[safePhotoIndex] || null;
  const labHref = `/lab?engine=${encodeURIComponent(engine.normalizedCode || engine.code)}`;

  function handleGalleryKeyDown(e, index) {
    if (verifiedEnginePhotos.length <= 1) return;
    let nextIndex = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % verifiedEnginePhotos.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + verifiedEnginePhotos.length) % verifiedEnginePhotos.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = verifiedEnginePhotos.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      setActivePhotoIndex(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div className="space-y-8">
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
            to={labHref}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
          >
            <Sliders className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            <span>Open Engine Bench</span>
          </Link>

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

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {copiedShare ? 'Share link copied to clipboard.' : ''}
      </div>

      <section className="bg-bp-panel border border-bp-line rounded-sm p-5 sm:p-7 border-l-4 border-l-bp-gold">
        <p className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-gold">
          Engine Record · {engine.maker}
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold font-mono-telemetry text-bp-ink mt-1">
          {engine.code}
        </h1>
        <p className="text-base text-bp-muted mt-2">{engine.name}</p>
        {engine.notes && <p className="text-sm text-bp-muted mt-2 max-w-2xl">{engine.notes}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {selectedPhoto && (
            <div className="space-y-3">
              <div
                id={`${galleryId}-panel`}
                role={verifiedEnginePhotos.length > 1 ? 'tabpanel' : undefined}
                aria-labelledby={
                  verifiedEnginePhotos.length > 1
                    ? `${galleryId}-tab-${safePhotoIndex}`
                    : undefined
                }
              >
                <LicensedPhoto
                  photo={selectedPhoto}
                  priority
                  showCategoryBadge
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
              </div>

              {verifiedEnginePhotos.length > 1 && (
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Verified engine photographs"
                >
                  {verifiedEnginePhotos.map((photo, idx) => {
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
          )}

          <section className="bg-bp-panel border border-bp-line rounded-sm p-5">
            <div className="pb-3 mb-2 border-b border-bp-line">
              <h2 className="text-xl font-bold uppercase text-bp-ink">Engine Specifications</h2>
              <p className="text-xs text-bp-muted mt-0.5">
                Select any source label to inspect publisher, market, and original URL.
              </p>
            </div>
            <dl>
              <div className="py-3.5 border-b border-bp-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <dt className="text-sm text-bp-muted">Configuration</dt>
                <dd className="font-mono-telemetry text-sm sm:text-base text-bp-ink font-medium">
                  {engine.configuration || 'Not verified'}
                </dd>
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

        <section className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
          <div className="space-y-3">
            <h2 className="text-xl font-bold uppercase text-bp-ink">
              Vehicles Using {engine.code}
            </h2>

            {cars.length >= 2 && (
              <Link
                to={`/compare?cars=${encodeURIComponent(cars[0].slug)},${encodeURIComponent(cars[1].slug)}`}
                className={`inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-3.5 rounded-sm bg-bp-panel-elevated border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors ${FOCUS_RING}`}
              >
                <ArrowLeftRight className="w-4 h-4 text-bp-gold shrink-0" aria-hidden="true" />
                <span>Compare vehicles using this engine</span>
              </Link>
            )}
          </div>

          {cars.length === 0 ? (
            <p className="text-sm text-bp-muted">No linked vehicles recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {cars.map((car) => (
                <li key={car.slug}>
                  <Link
                    to={`/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold transition-colors ${FOCUS_RING}`}
                  >
                    <div>
                      <p className="font-medium text-bp-ink">
                        {car.make} {car.model} {car.generation}
                      </p>
                      <p className="text-xs font-mono-telemetry text-bp-muted">
                        {car.primaryChassisCode ? `${car.primaryChassisCode} · ` : ''}
                        {car.years.start}–{car.years.end || 'Present'}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-bp-gold shrink-0" aria-hidden="true" />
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
