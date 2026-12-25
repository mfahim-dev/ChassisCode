import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Cog,
  Database,
  Info,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { compareCars, getCars } from '../api/client.js';
import DimensionOverlay from '../components/DimensionOverlay.jsx';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import SourceBadge from '../components/SourceBadge.jsx';
import VehiclePicker from '../components/VehiclePicker.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const QUICK_PAIRS = [
  {
    label: 'Toyota Corolla E210 vs Nissan Skyline R34',
    a: 'toyota-corolla-e210',
    b: 'nissan-skyline-r34',
  },
  {
    label: 'Hyundai IONIQ 5 vs Kia EV6',
    a: 'hyundai-ioniq-5-ne',
    b: 'kia-ev6-cv',
  },
  {
    label: 'Suzuki Alto HA36S vs Ford F-150 P702',
    a: 'suzuki-alto-ha36s',
    b: 'ford-f-150-p702',
  },
];

function formatFieldValue(field) {
  if (!field || field.value === null || field.value === undefined) return null;
  if (typeof field.value === 'number') {
    const formatted = field.value.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return field.unit ? `${formatted} ${field.unit}` : formatted;
  }
  return field.unit ? `${field.value} ${field.unit}` : String(field.value);
}

function formatYearRange(years) {
  if (!years?.start) return '';
  if (years.end && years.end === years.start) return String(years.start);
  return `${years.start}–${years.end || 'Present'}`;
}

function getRowLeader(row) {
  if (!row.polarity || !row.diff) return null;
  if (
    row.diff.status === 'missing' ||
    row.diff.status === 'unit_mismatch' ||
    row.diff.direction === 'equal'
  ) {
    return null;
  }
  const valA = Number(row.fieldA?.value);
  const valB = Number(row.fieldB?.value);
  if (!Number.isFinite(valA) || !Number.isFinite(valB) || valA === valB) return null;
  if (row.polarity === 'higher') return valA > valB ? 'A' : 'B';
  if (row.polarity === 'lower') return valA < valB ? 'A' : 'B';
  return null;
}

function VehicleHeaderCard({ slotLabel, accent, car, engine, sources }) {
  const detailPath = `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`;
  const isVerified = car.level === 'verified';
  const importSourceId = car.importSource?.sourceId || '';
  const importSourceDoc = importSourceId ? sources?.[importSourceId] : null;
  const accentBorder = accent === 'gold' ? 'border-t-2 border-t-bp-gold' : 'border-t-2 border-t-bp-mint';
  const accentText = accent === 'gold' ? 'text-bp-gold' : 'text-bp-mint';

  return (
    <article className={`bg-bp-panel border border-bp-line ${accentBorder} rounded-sm p-4 space-y-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-telemetry">
            <span className={`${accentText} uppercase font-semibold`}>{slotLabel}</span>
            {isVerified ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-bp-mint/50 bg-bp-mint/10 text-bp-mint">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-bp-gold/50 bg-bp-gold/10 text-bp-gold">
                <Database className="w-3 h-3" aria-hidden="true" />
                Basic
              </span>
            )}
            <span className="text-bp-muted">{formatYearRange(car.years)}</span>
          </div>

          <h2 className="text-2xl font-bold uppercase text-bp-ink mt-1">
            <Link to={detailPath} className={`hover:text-bp-gold transition-colors rounded-sm ${FOCUS_RING}`}>
              {car.make} {car.model} <span className="text-bp-muted font-semibold">{car.generation}</span>
            </Link>
          </h2>
          {car.variant && <p className="text-xs text-bp-muted mt-0.5">{car.variant}</p>}
        </div>

        {car.primaryChassisCode && (
          <Link
            to={`/c/${car.primaryChassisCode.toLowerCase()}`}
            className={`shrink-0 min-h-[44px] inline-flex items-center px-3 bg-bp-ground border border-bp-line-control border-l-2 border-l-bp-gold hover:border-bp-gold rounded-sm font-mono-telemetry text-xs font-semibold text-bp-ink ${FOCUS_RING}`}
          >
            {car.primaryChassisCode}
          </Link>
        )}
      </div>

      {isVerified ? (
        <LicensedPhoto
          photo={car.photos?.[0]}
          imageHref={detailPath}
          sizes="(max-width: 1024px) 100vw, 50vw"
          record={{
            title: `${car.make} ${car.model}`,
            subtitle: car.variant || car.generation,
            code: car.primaryChassisCode || car.generation,
            yearLabel: formatYearRange(car.years),
            bodyType: car.bodyType,
            catalogId: car.slug,
          }}
        />
      ) : (
        <div className="p-3.5 rounded-sm bg-bp-ground border border-bp-line flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-bp-ink">Basic catalog record</p>
            <p className="text-[11px] text-bp-muted">
              Imported from {car.importSource?.provider || 'external catalog'}. Specs not verified yet.
            </p>
          </div>
          {importSourceDoc && (
            <SourceBadge
              field={{
                value: car.importSource?.provider,
                sourceId: importSourceId,
                confidence: importSourceDoc.type || 'official',
                market: car.region,
                notes: importSourceDoc.notes,
              }}
              source={importSourceDoc}
              fieldLabel={`${car.make} ${car.model} catalog source`}
            />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-bp-line text-xs">
        <div className="inline-flex items-center gap-1.5 font-mono-telemetry text-bp-muted">
          {car.powertrainType === 'EV' ? (
            <>
              <Zap className="w-3.5 h-3.5 text-bp-mint" aria-hidden="true" />
              <span className="text-bp-ink">Electric (No ICE)</span>
            </>
          ) : engine ? (
            <>
              <Cog className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
              <Link
                to={`/engines/${engine.normalizedCode}`}
                className={`text-bp-ink underline decoration-bp-line-control hover:decoration-bp-gold underline-offset-4 rounded-sm ${FOCUS_RING}`}
              >
                {engine.code}
              </Link>
            </>
          ) : (
            <span>Engine: Not verified</span>
          )}
        </div>

        <Link
          to={detailPath}
          className={`inline-flex items-center gap-1 text-bp-ink hover:text-bp-gold font-medium min-h-[44px] px-2 rounded-sm transition-colors ${FOCUS_RING}`}
        >
          <span>Full specs</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function DifferenceCell({ diff, categorical }) {
  if (categorical) {
    if (categorical === 'missing') {
      return <span className="text-xs font-mono-telemetry text-bp-muted">Missing data</span>;
    }
    if (categorical === 'same') {
      return <span className="text-xs font-mono-telemetry text-bp-mint">Same</span>;
    }
    return <span className="text-xs font-mono-telemetry text-bp-ink">Different</span>;
  }

  if (!diff || diff.status === 'missing') {
    return <span className="text-xs font-mono-telemetry text-bp-muted">Missing data</span>;
  }

  if (diff.status === 'unit_mismatch') {
    return (
      <span className="text-xs font-mono-telemetry text-bp-gold">
        Different units ({diff.leftUnit || '?'} vs {diff.rightUnit || '?'})
      </span>
    );
  }

  if (diff.direction === 'equal') {
    return <span className="text-xs font-mono-telemetry text-bp-mint">Equal</span>;
  }

  const sign = diff.delta > 0 ? '+' : '';
  const formattedDelta = diff.delta.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const pct =
    diff.percentDiff !== null && diff.percentDiff !== undefined
      ? ` (${diff.percentDiff > 0 ? '+' : ''}${diff.percentDiff}%)`
      : '';

  return (
    <span className="text-xs font-mono-telemetry text-bp-ink">
      {sign}
      {formattedDelta}
      {diff.unit ? ` ${diff.unit}` : ''}
      <span className="text-bp-muted">{pct}</span>
    </span>
  );
}

function ValueCell({ field, sources, fieldLabel, textFallback, isLeader, leaderAccent }) {
  const leaderPill = isLeader ? (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-mono-telemetry uppercase tracking-wider border shrink-0 ${
        leaderAccent === 'gold'
          ? 'border-bp-gold/60 bg-bp-gold/15 text-bp-gold'
          : 'border-bp-mint/60 bg-bp-mint/15 text-bp-mint'
      }`}
    >
      <span aria-hidden="true">▲</span>
      <span>Lead</span>
    </span>
  ) : null;

  if (textFallback !== undefined) {
    if (!textFallback) {
      return <span className="text-sm font-mono-telemetry text-bp-muted">Not verified</span>;
    }
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-mono-telemetry text-bp-ink">{textFallback}</span>
        {leaderPill}
      </div>
    );
  }

  const formatted = formatFieldValue(field);
  if (!formatted) {
    return <span className="text-sm font-mono-telemetry text-bp-muted">Not verified</span>;
  }

  const source = field?.sourceId ? sources?.[field.sourceId] : null;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 w-full">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-sm font-mono-telemetry font-medium tabular-nums text-bp-ink leading-snug">
          {formatted}
        </span>
        {leaderPill}
      </div>
      <div className="shrink-0">
        <SourceBadge field={field} source={source} fieldLabel={fieldLabel} />
      </div>
    </div>
  );
}

function CompareSkeleton() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Loading comparison">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[0, 1].map((idx) => (
          <div key={idx} className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-4">
            <div className="space-y-2">
              <div className="h-4 w-36 bg-bp-panel-elevated rounded-sm" />
              <div className="h-7 w-64 bg-bp-panel-elevated rounded-sm" />
            </div>
            <div className="h-52 w-full bg-bp-ground border border-bp-line rounded-sm" />
            <div className="h-5 w-40 bg-bp-panel-elevated rounded-sm" />
          </div>
        ))}
      </div>

      <div className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3">
        <div className="h-5 w-56 bg-bp-panel-elevated rounded-sm" />
        <div className="h-40 w-full bg-bp-ground border border-bp-line rounded-sm" />
      </div>

      <div className="bg-bp-panel border border-bp-line rounded-sm divide-y divide-bp-line">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="h-5 w-28 bg-bp-panel-elevated rounded-sm" />
            <div className="h-5 w-36 bg-bp-panel-elevated rounded-sm" />
            <div className="h-5 w-36 bg-bp-panel-elevated rounded-sm" />
            <div className="h-5 w-24 bg-bp-panel-elevated rounded-sm md:ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ComparePage() {
  usePageMeta({
    title: 'Compare Vehicles — ChassisCode',
    description:
      'Side-by-side comparison of source-verified vehicle specifications, unit-safe diffs, and proportional millimeter dimension overlays.',
    canonicalPath: '/compare',
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCars = searchParams.get('cars') || '';
  const parsedSlugs = rawCars
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const slugA = parsedSlugs[0] || '';
  const slugB = parsedSlugs[1] || '';

  const [payload, setPayload] = useState(null);
  const [singleCarA, setSingleCarA] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [shareStatus, setShareStatus] = useState('idle'); // 'idle' | 'copied' | 'error'
  const shareTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  // Load single-car preview when only ?cars=slugA is provided
  useEffect(() => {
    if (!slugA || slugB) {
      if (!slugA) setSingleCarA(null);
      return undefined;
    }
    if (singleCarA?.slug === slugA) return undefined;

    let active = true;
    const query = slugA.replace(/-/g, ' ');
    getCars({ q: query, limit: 20 })
      .then((res) => {
        if (!active) return;
        const match = (res.items || []).find((item) => item.slug === slugA) || null;
        setSingleCarA(match);
      })
      .catch(() => {
        if (active) setSingleCarA(null);
      });

    return () => {
      active = false;
    };
  }, [slugA, slugB, singleCarA?.slug]);

  useEffect(() => {
    if (!slugA || !slugB) {
      setPayload(null);
      setError('');
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    compareCars(slugA, slugB)
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (active) {
          setPayload(null);
          setError(err.message || 'Unable to load comparison');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slugA, slugB, retryCount]);

  const carA = payload?.cars?.[0] || (slugA && !slugB ? singleCarA : null);
  const carB = payload?.cars?.[1] || null;
  const engineA = payload?.engines?.[0] || null;
  const engineB = payload?.engines?.[1] || null;
  const sources = payload?.sources || {};

  useEffect(() => {
    if (carA && carB) {
      document.title = `${carA.make} ${carA.model} vs ${carB.make} ${carB.model} — ChassisCode`;
    } else if (carA) {
      document.title = `Compare ${carA.make} ${carA.model} — ChassisCode`;
    } else {
      document.title = 'Compare Vehicles — ChassisCode';
    }
  }, [carA, carB]);

  function setPair(nextA, nextB) {
    if (nextA && nextB) {
      setSearchParams({ cars: `${nextA},${nextB}` });
    } else if (nextA) {
      setSearchParams({ cars: nextA });
    } else if (nextB) {
      setSearchParams({ cars: nextB });
    } else {
      setSearchParams({});
    }
  }

  function handleSwap() {
    if (!slugA || !slugB) return;
    setPair(slugB, slugA);
  }

  function handleShare() {
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    if (!navigator.clipboard?.writeText) {
      setShareStatus('error');
      shareTimerRef.current = setTimeout(() => setShareStatus('idle'), 3500);
      return;
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setShareStatus('copied');
        shareTimerRef.current = setTimeout(() => setShareStatus('idle'), 2500);
      })
      .catch(() => {
        setShareStatus('error');
        shareTimerRef.current = setTimeout(() => setShareStatus('idle'), 3500);
      });
  }

  const showEvRows =
    carA?.powertrainType === 'EV' ||
    carB?.powertrainType === 'EV' ||
    carA?.specs?.batteryKwh?.value !== null ||
    carB?.specs?.batteryKwh?.value !== null;

  const specRows = useMemo(() => {
    if (!payload?.cars?.[0] || !payload?.cars?.[1]) return [];
    const aCar = payload.cars[0];
    const bCar = payload.cars[1];
    const diffs = payload.differences || {};

    const rows = [
      { key: 'power', label: 'Power', fieldA: aCar.specs?.power, fieldB: bCar.specs?.power, diff: diffs.power, polarity: 'higher' },
      { key: 'torque', label: 'Torque', fieldA: aCar.specs?.torque, fieldB: bCar.specs?.torque, diff: diffs.torque, polarity: 'higher' },
      {
        key: 'drivetrain',
        label: 'Drivetrain',
        fieldA: aCar.drivetrain,
        fieldB: bCar.drivetrain,
        categorical:
          !aCar.drivetrain?.value || !bCar.drivetrain?.value
            ? 'missing'
            : String(aCar.drivetrain.value).toLowerCase() === String(bCar.drivetrain.value).toLowerCase()
              ? 'same'
              : 'different',
      },
      {
        key: 'transmission',
        label: 'Transmission',
        fieldA: aCar.transmission,
        fieldB: bCar.transmission,
        categorical:
          !aCar.transmission?.value || !bCar.transmission?.value
            ? 'missing'
            : String(aCar.transmission.value).toLowerCase() === String(bCar.transmission.value).toLowerCase()
              ? 'same'
              : 'different',
      },
      {
        key: 'powertrain',
        label: 'Engine / Powertrain',
        textA: aCar.powertrainType === 'EV' ? 'Electric (No ICE)' : aCar.engineCode || null,
        textB: bCar.powertrainType === 'EV' ? 'Electric (No ICE)' : bCar.engineCode || null,
        categorical: (() => {
          const a = aCar.powertrainType === 'EV' ? 'Electric (No ICE)' : aCar.engineCode || null;
          const b = bCar.powertrainType === 'EV' ? 'Electric (No ICE)' : bCar.engineCode || null;
          if (!a || !b) return 'missing';
          return a.toLowerCase() === b.toLowerCase() ? 'same' : 'different';
        })(),
      },
    ];

    if (showEvRows) {
      rows.push(
        {
          key: 'batteryKwh',
          label: 'Battery Capacity',
          fieldA: aCar.specs?.batteryKwh,
          fieldB: bCar.specs?.batteryKwh,
          diff: diffs.batteryKwh,
          polarity: 'higher',
        },
        {
          key: 'chargingArchitecture',
          label: 'Charging Architecture',
          fieldA: aCar.specs?.chargingArchitecture,
          fieldB: bCar.specs?.chargingArchitecture,
          categorical:
            !aCar.specs?.chargingArchitecture?.value || !bCar.specs?.chargingArchitecture?.value
              ? 'missing'
              : String(aCar.specs.chargingArchitecture.value).toLowerCase() ===
                  String(bCar.specs.chargingArchitecture.value).toLowerCase()
                ? 'same'
                : 'different',
        }
      );
    }

    rows.push(
      { key: 'weightKg', label: 'Curb Weight', fieldA: aCar.specs?.weightKg, fieldB: bCar.specs?.weightKg, diff: diffs.weightKg, polarity: 'lower' },
      { key: 'zeroTo100Sec', label: '0–100 km/h', fieldA: aCar.specs?.zeroTo100Sec, fieldB: bCar.specs?.zeroTo100Sec, diff: diffs.zeroTo100Sec, polarity: 'lower' },
      { key: 'topSpeedKmh', label: 'Top Speed', fieldA: aCar.specs?.topSpeedKmh, fieldB: bCar.specs?.topSpeedKmh, diff: diffs.topSpeedKmh, polarity: 'higher' },
      { key: 'wheelbaseMm', label: 'Wheelbase', fieldA: aCar.specs?.wheelbaseMm, fieldB: bCar.specs?.wheelbaseMm, diff: diffs.wheelbaseMm },
      { key: 'lengthMm', label: 'Length', fieldA: aCar.specs?.lengthMm, fieldB: bCar.specs?.lengthMm, diff: diffs.lengthMm },
      { key: 'widthMm', label: 'Width', fieldA: aCar.specs?.widthMm, fieldB: bCar.specs?.widthMm, diff: diffs.widthMm },
      { key: 'heightMm', label: 'Height', fieldA: aCar.specs?.heightMm, fieldB: bCar.specs?.heightMm, diff: diffs.heightMm }
    );

    return rows;
  }, [payload, showEvRows]);

  const visibleSpecRows = useMemo(() => {
    if (!differencesOnly) return specRows;
    return specRows.filter((row) => {
      if (row.categorical === 'same') return false;
      if (row.diff?.direction === 'equal') return false;
      const aMissing = row.fieldA?.value === null || row.fieldA?.value === undefined;
      const bMissing = row.fieldB?.value === null || row.fieldB?.value === undefined;
      if (aMissing && bMissing) return false;
      return true;
    });
  }, [specRows, differencesOnly]);

  const carsWithNotes = [carA, carB].filter((c) => c && c.marketNotes?.length > 0);

  return (
    <div className="space-y-8">
      <section className="border-b border-bp-line pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold">
            Measured Comparison
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-bp-ink mt-1">Compare Vehicles</h1>
          <p className="mt-2 text-sm text-bp-muted max-w-2xl">
            Side-by-side sourced figures with unit-safe differences. Missing or mismatched values are flagged honestly
            rather than estimated.
          </p>
        </div>

        {payload?.cars?.[0] && payload?.cars?.[1] && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer ${FOCUS_RING}`}
            >
              {shareStatus === 'copied' ? (
                <>
                  <Check className="w-4 h-4 text-bp-mint" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                  <span>Copy share link</span>
                </>
              )}
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              {shareStatus === 'copied'
                ? 'Comparison link copied to clipboard.'
                : shareStatus === 'error'
                  ? 'Unable to copy link automatically. Please copy the URL from your browser address bar.'
                  : ''}
            </span>
          </div>
        )}
      </section>

      {shareStatus === 'error' && (
        <div
          className="p-3 rounded-sm border border-bp-gold/60 bg-bp-panel text-xs font-mono-telemetry text-bp-gold"
          role="status"
          aria-live="polite"
        >
          Clipboard access is unavailable in this browser. Copy the page URL from your address bar to share.
        </div>
      )}

      {/* Vehicle Selectors with Inline Swap */}
      <section
        aria-label="Select two vehicles to compare"
        className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 md:gap-4 items-end">
          <VehiclePicker
            label="Vehicle A"
            accent="gold"
            selectedCar={carA}
            selectedSlugFallback={slugA}
            excludedSlug={slugB}
            onSelect={(nextA, item) => {
              if (item && !slugB) setSingleCarA(item);
              setPair(nextA, slugB);
            }}
            onClear={slugA ? () => setPair(slugB, '') : undefined}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              disabled={!slugA || !slugB}
              aria-label="Swap Vehicle A and Vehicle B"
              title="Swap Vehicle A and Vehicle B"
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors ${FOCUS_RING}`}
            >
              <ArrowLeftRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
              <span className="md:sr-only">Swap A &amp; B</span>
            </button>
          </div>

          <VehiclePicker
            label="Vehicle B"
            accent="mint"
            selectedCar={carB}
            selectedSlugFallback={slugB}
            excludedSlug={slugA}
            onSelect={(nextB) => setPair(slugA, nextB)}
            onClear={slugB ? () => setPair(slugA, '') : undefined}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-bp-line">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted">
            Quick pairs:
          </span>
          {QUICK_PAIRS.map((pair) => (
            <button
              key={`${pair.a}-${pair.b}`}
              type="button"
              onClick={() => setPair(pair.a, pair.b)}
              className={`min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
            >
              {pair.label}
            </button>
          ))}
        </div>
      </section>

      {loading && <CompareSkeleton />}

      {error && (
        <div
          className="p-4 rounded-sm border border-[#FF8A80] bg-bp-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <p className="text-sm text-bp-ink">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer shrink-0 ${FOCUS_RING}`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && (!payload?.cars?.[0] || !payload?.cars?.[1]) && (
        <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center space-y-2">
          {slugA && !slugB ? (
            <>
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-gold">
                Vehicle A Ready
              </p>
              <p className="text-xl font-display font-bold uppercase text-bp-ink">
                {carA
                  ? `Now pick Vehicle B to compare against ${carA.make} ${carA.model} (${carA.generation})`
                  : `Vehicle A (${slugA}) selected — now pick Vehicle B`}
              </p>
              <p className="text-sm text-bp-muted">
                Use the Vehicle B search box above or select one of the quick pairs to inspect side-by-side sourced specs.
              </p>
            </>
          ) : (
            <>
              <p className="text-xl font-display font-bold uppercase text-bp-ink">Pick two vehicles to compare</p>
              <p className="text-sm text-bp-muted">
                Search both slots above or select one of the quick pairs to inspect side-by-side sourced specs.
              </p>
            </>
          )}
        </div>
      )}

      {!loading && !error && payload?.cars?.[0] && payload?.cars?.[1] && (
        <>
          {/* Identity Header Cards */}
          <section aria-label="Compared vehicles" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <VehicleHeaderCard slotLabel="Vehicle A" accent="gold" car={carA} engine={engineA} sources={sources} />
            <VehicleHeaderCard slotLabel="Vehicle B" accent="mint" car={carB} engine={engineB} sources={sources} />
          </section>

          {/* Verified Dimension Overlay */}
          <DimensionOverlay
            cars={[carA, carB]}
            title="Verified Dimension Overlay (B vs A)"
          />

          {/* Comparison Matrix */}
          <section
            aria-label="Specification comparison"
            className="bg-bp-panel border border-bp-line rounded-sm overflow-visible"
          >
            {/* Matrix Toolbar */}
            <div className="px-4 py-3 border-b border-bp-line flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-base font-bold uppercase text-bp-ink">Specification Matrix</h2>
                <p className="text-xs font-mono-telemetry text-bp-muted">
                  Showing {visibleSpecRows.length} of {specRows.length} specifications · ▲ Lead marks higher power/torque/speed or lower weight/0–100 time
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={differencesOnly}
                onClick={() => setDifferencesOnly((prev) => !prev)}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
                  differencesOnly
                    ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                    : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Differences only</span>
              </button>
            </div>

            {/* Sticky Desktop Column Header */}
            <div className="hidden md:grid md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_210px] sticky top-0 z-10 border-b border-bp-line bg-bp-ground shadow-sm text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted divide-x divide-bp-line/50">
              <div className="px-4 py-3">Specification</div>
              <div className="px-4 py-3 text-bp-gold">
                A · {carA.make} {carA.model} ({carA.generation})
              </div>
              <div className="px-4 py-3 text-bp-mint">
                B · {carB.make} {carB.model} ({carB.generation})
              </div>
              <div className="px-4 py-3 text-right">Difference (B vs A)</div>
            </div>

            {visibleSpecRows.length === 0 ? (
              <div className="p-6 text-center text-sm text-bp-muted">
                All compared specifications are identical. Disable &ldquo;Differences only&rdquo; to view all rows.
              </div>
            ) : (
              <div className="divide-y divide-bp-line">
                {visibleSpecRows.map((row) => {
                  const leader = getRowLeader(row);
                  const aLeads = leader === 'A';
                  const bLeads = leader === 'B';

                  return (
                    <div key={row.key} className="px-4 py-3.5 md:p-0">
                      {/* Desktop 4-column row */}
                      <div className="hidden md:grid md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_210px] items-stretch divide-x divide-bp-line/40">
                        <div className="px-4 py-3.5 flex items-center text-sm font-medium text-bp-muted">
                          {row.label}
                        </div>
                        <div
                          className={`px-4 py-3.5 flex items-center ${
                            aLeads ? 'bg-bp-gold/10 border-l-2 border-l-bp-gold' : ''
                          }`}
                        >
                          <ValueCell
                            field={row.fieldA}
                            sources={sources}
                            fieldLabel={`${carA.make} ${carA.model} ${row.label}`}
                            textFallback={row.textA}
                            isLeader={aLeads}
                            leaderAccent="gold"
                          />
                        </div>
                        <div
                          className={`px-4 py-3.5 flex items-center ${
                            bLeads ? 'bg-bp-mint/10 border-l-2 border-l-bp-mint' : ''
                          }`}
                        >
                          <ValueCell
                            field={row.fieldB}
                            sources={sources}
                            fieldLabel={`${carB.make} ${carB.model} ${row.label}`}
                            textFallback={row.textB}
                            isLeader={bLeads}
                            leaderAccent="mint"
                          />
                        </div>
                        <div className="px-4 py-3.5 flex items-center justify-end text-right tabular-nums">
                          <DifferenceCell diff={row.diff} categorical={row.categorical} />
                        </div>
                      </div>

                      {/* Mobile stacked card row (375px safe) */}
                      <div className="md:hidden space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-muted">
                            {row.label}
                          </span>
                          <DifferenceCell diff={row.diff} categorical={row.categorical} />
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                          <div
                            className={`p-2.5 rounded-sm bg-bp-ground border border-bp-line border-l-2 border-l-bp-gold space-y-1 ${
                              aLeads ? 'bg-bp-gold/10' : ''
                            }`}
                          >
                            <span className="block text-[11px] font-mono-telemetry text-bp-gold">
                              A · {carA.make} {carA.model}
                            </span>
                            <ValueCell
                              field={row.fieldA}
                              sources={sources}
                              fieldLabel={`${carA.make} ${carA.model} ${row.label}`}
                              textFallback={row.textA}
                              isLeader={aLeads}
                              leaderAccent="gold"
                            />
                          </div>

                          <div
                            className={`p-2.5 rounded-sm bg-bp-ground border border-bp-line border-l-2 border-l-bp-mint space-y-1 ${
                              bLeads ? 'bg-bp-mint/10' : ''
                            }`}
                          >
                            <span className="block text-[11px] font-mono-telemetry text-bp-mint">
                              B · {carB.make} {carB.model}
                            </span>
                            <ValueCell
                              field={row.fieldB}
                              sources={sources}
                              fieldLabel={`${carB.make} ${carB.model} ${row.label}`}
                              textFallback={row.textB}
                              isLeader={bLeads}
                              leaderAccent="mint"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Market Notes (collapses cleanly when only 1 vehicle has notes) */}
          {carsWithNotes.length > 0 && (
            <section
              aria-label="Market and regional notes"
              className={`grid grid-cols-1 gap-6 ${carsWithNotes.length > 1 ? 'md:grid-cols-2' : ''}`}
            >
              {carsWithNotes.map((car) => (
                <div key={car.slug} className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-2">
                  <h2 className="text-base font-bold uppercase text-bp-ink inline-flex items-center gap-2">
                    <Info className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                    <span>
                      {car.make} {car.model} Notes
                    </span>
                  </h2>
                  <ul className="space-y-1.5 text-xs text-bp-muted">
                    {car.marketNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
