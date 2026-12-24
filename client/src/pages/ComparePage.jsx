import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Cog,
  Database,
  Info,
  Search,
  Share2,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { compareCars, getCars } from '../api/client.js';
import DimensionOverlay from '../components/DimensionOverlay.jsx';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import SourceBadge from '../components/SourceBadge.jsx';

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

function VehiclePicker({ label, selectedCar, excludedSlug, onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      getCars({ q: query.trim() || undefined, limit: 8 })
        .then((data) => {
          if (!active) return;
          const items = (data.items || []).filter((item) => item.slug !== excludedSlug);
          setResults(items);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open, excludedSlug]);

  const inputId = `picker-${label.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3] mb-1.5"
      >
        {label}
      </label>

      <div className="relative">
        <Search
          className="w-4 h-4 text-[#B7CCE3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          value={open ? query : selectedCar ? `${selectedCar.make} ${selectedCar.model} (${selectedCar.generation})` : query}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
          }}
          placeholder="Search make, model, or chassis code..."
          autoComplete="off"
          className="w-full min-h-[44px] pl-9 pr-10 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3]"
        />
        {open && query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={`Clear ${label} search`}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-[#14477A] border border-[#3D6A99] rounded-sm shadow-2xl max-h-72 overflow-y-auto divide-y divide-[#3D6A99]"
        >
          {searching && (
            <p className="px-3.5 py-3 text-xs font-mono-telemetry text-[#B7CCE3]">Searching catalog...</p>
          )}
          {!searching && results.length === 0 && (
            <p className="px-3.5 py-3 text-xs text-[#B7CCE3]">No matching vehicles found.</p>
          )}
          {!searching &&
            results.map((item) => (
              <button
                key={item.slug}
                type="button"
                role="option"
                aria-selected={selectedCar?.slug === item.slug}
                onClick={() => {
                  onSelect(item.slug);
                  setOpen(false);
                  setQuery('');
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#0F3A66] flex items-center justify-between gap-3 cursor-pointer min-h-[44px]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F8FC] truncate">
                    {item.make} {item.model}{' '}
                    <span className="text-[#B7CCE3] font-normal">{item.generation}</span>
                  </p>
                  <p className="text-[11px] font-mono-telemetry text-[#B7CCE3] truncate">
                    {formatYearRange(item.years)} · {item.bodyType}
                    {item.primaryChassisCode ? ` · ${item.primaryChassisCode}` : ''}
                  </p>
                </div>

                <span
                  className={`shrink-0 text-[11px] font-mono-telemetry px-2 py-0.5 rounded-sm border ${
                    item.level === 'verified'
                      ? 'border-[#7EE2B8]/50 bg-[#7EE2B8]/10 text-[#7EE2B8]'
                      : 'border-[#FFD23F]/50 bg-[#FFD23F]/10 text-[#FFD23F]'
                  }`}
                >
                  {item.level === 'verified' ? 'Verified' : 'Basic'}
                </span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function VehicleHeaderCard({ slotLabel, car, engine, sources }) {
  const detailPath = `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`;
  const isVerified = car.level === 'verified';
  const importSourceId = car.importSource?.sourceId || '';
  const importSourceDoc = importSourceId ? sources?.[importSourceId] : null;

  return (
    <article className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-telemetry">
            <span className="text-[#B7CCE3] uppercase">{slotLabel}</span>
            {isVerified ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#7EE2B8]/50 bg-[#7EE2B8]/10 text-[#7EE2B8]">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#FFD23F]/50 bg-[#FFD23F]/10 text-[#FFD23F]">
                <Database className="w-3 h-3" aria-hidden="true" />
                Basic
              </span>
            )}
            <span className="text-[#B7CCE3]">{formatYearRange(car.years)}</span>
          </div>

          <h2 className="text-2xl font-bold uppercase text-[#F4F8FC] mt-1">
            <Link to={detailPath} className="hover:text-[#FFD23F] transition-colors">
              {car.make} {car.model} <span className="text-[#B7CCE3] font-semibold">{car.generation}</span>
            </Link>
          </h2>
          {car.variant && <p className="text-xs text-[#B7CCE3] mt-0.5">{car.variant}</p>}
        </div>

        {car.primaryChassisCode && (
          <Link
            to={`/c/${car.primaryChassisCode.toLowerCase()}`}
            className="shrink-0 px-2.5 py-1 bg-[#0B2F55] border border-[#3D6A99] border-l-2 border-l-[#FFD23F] hover:border-[#FFD23F] rounded-sm font-mono-telemetry text-xs font-semibold text-[#F4F8FC]"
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
        <div className="p-3.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[#F4F8FC]">Basic catalog record</p>
            <p className="text-[11px] text-[#B7CCE3]">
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#3D6A99] text-xs">
        <div className="inline-flex items-center gap-1.5 font-mono-telemetry text-[#B7CCE3]">
          {car.powertrainType === 'EV' ? (
            <>
              <Zap className="w-3.5 h-3.5 text-[#7EE2B8]" aria-hidden="true" />
              <span className="text-[#F4F8FC]">Electric (No ICE)</span>
            </>
          ) : engine ? (
            <>
              <Cog className="w-3.5 h-3.5 text-[#FFD23F]" aria-hidden="true" />
              <Link
                to={`/engines/${engine.normalizedCode}`}
                className="text-[#F4F8FC] underline decoration-[#3D6A99] hover:decoration-[#FFD23F] underline-offset-4"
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
          className="inline-flex items-center gap-1 text-[#F4F8FC] hover:text-[#FFD23F] font-medium min-h-[36px] transition-colors"
        >
          <span>Full specs</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#FFD23F]" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function DifferenceCell({ diff, categorical }) {
  if (categorical) {
    if (categorical === 'missing') {
      return <span className="text-xs font-mono-telemetry text-[#B7CCE3]">Missing data</span>;
    }
    if (categorical === 'same') {
      return <span className="text-xs font-mono-telemetry text-[#7EE2B8]">Same</span>;
    }
    return <span className="text-xs font-mono-telemetry text-[#F4F8FC]">Different</span>;
  }

  if (!diff || diff.status === 'missing') {
    return <span className="text-xs font-mono-telemetry text-[#B7CCE3]">Missing data</span>;
  }

  if (diff.status === 'unit_mismatch') {
    return (
      <span className="text-xs font-mono-telemetry text-[#FFD23F]">
        Different units ({diff.leftUnit || '?'} vs {diff.rightUnit || '?'})
      </span>
    );
  }

  if (diff.direction === 'equal') {
    return <span className="text-xs font-mono-telemetry text-[#7EE2B8]">Equal</span>;
  }

  const sign = diff.delta > 0 ? '+' : '';
  const formattedDelta = diff.delta.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const pct =
    diff.percentDiff !== null && diff.percentDiff !== undefined
      ? ` (${diff.percentDiff > 0 ? '+' : ''}${diff.percentDiff}%)`
      : '';

  return (
    <span className="text-xs font-mono-telemetry text-[#F4F8FC]">
      {sign}
      {formattedDelta}
      {diff.unit ? ` ${diff.unit}` : ''}
      <span className="text-[#B7CCE3]">{pct}</span>
    </span>
  );
}

function ValueCell({ field, sources, fieldLabel, textFallback }) {
  if (textFallback !== undefined) {
    if (!textFallback) {
      return <span className="text-sm font-mono-telemetry text-[#B7CCE3]">Not verified</span>;
    }
    return <span className="text-sm font-mono-telemetry text-[#F4F8FC]">{textFallback}</span>;
  }

  const formatted = formatFieldValue(field);
  if (!formatted) {
    return <span className="text-sm font-mono-telemetry text-[#B7CCE3]">Not verified</span>;
  }

  const source = field?.sourceId ? sources?.[field.sourceId] : null;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 w-full">
      <span className="text-sm font-mono-telemetry font-medium tabular-nums text-[#F4F8FC] leading-snug">
        {formatted}
      </span>
      <div className="shrink-0">
        <SourceBadge field={field} source={source} fieldLabel={fieldLabel} />
      </div>
    </div>
  );
}

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCars = searchParams.get('cars') || '';
  const parsedSlugs = rawCars
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const slugA = parsedSlugs[0] || '';
  const slugB = parsedSlugs[1] || '';

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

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
  }, [slugA, slugB]);

  function setPair(nextA, nextB) {
    if (!nextA || !nextB) return;
    setSearchParams({ cars: `${nextA},${nextB}` });
  }

  function handleSwap() {
    if (!slugA || !slugB) return;
    setPair(slugB, slugA);
  }

  function handleShare() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const carA = payload?.cars?.[0] || null;
  const carB = payload?.cars?.[1] || null;
  const engineA = payload?.engines?.[0] || null;
  const engineB = payload?.engines?.[1] || null;
  const differences = payload?.differences || {};
  const sources = payload?.sources || {};

  const showEvRows =
    carA?.powertrainType === 'EV' ||
    carB?.powertrainType === 'EV' ||
    carA?.specs?.batteryKwh?.value !== null ||
    carB?.specs?.batteryKwh?.value !== null;

  const specRows = [];
  if (carA && carB) {
    specRows.push(
      { key: 'power', label: 'Power', fieldA: carA.specs?.power, fieldB: carB.specs?.power, diff: differences.power },
      { key: 'torque', label: 'Torque', fieldA: carA.specs?.torque, fieldB: carB.specs?.torque, diff: differences.torque },
      {
        key: 'drivetrain',
        label: 'Drivetrain',
        fieldA: carA.drivetrain,
        fieldB: carB.drivetrain,
        categorical:
          !carA.drivetrain?.value || !carB.drivetrain?.value
            ? 'missing'
            : String(carA.drivetrain.value).toLowerCase() === String(carB.drivetrain.value).toLowerCase()
              ? 'same'
              : 'different',
      },
      {
        key: 'transmission',
        label: 'Transmission',
        fieldA: carA.transmission,
        fieldB: carB.transmission,
        categorical:
          !carA.transmission?.value || !carB.transmission?.value
            ? 'missing'
            : String(carA.transmission.value).toLowerCase() === String(carB.transmission.value).toLowerCase()
              ? 'same'
              : 'different',
      },
      {
        key: 'powertrain',
        label: 'Engine / Powertrain',
        textA: carA.powertrainType === 'EV' ? 'Electric (No ICE)' : carA.engineCode || null,
        textB: carB.powertrainType === 'EV' ? 'Electric (No ICE)' : carB.engineCode || null,
        categorical: (() => {
          const a = carA.powertrainType === 'EV' ? 'Electric (No ICE)' : carA.engineCode || null;
          const b = carB.powertrainType === 'EV' ? 'Electric (No ICE)' : carB.engineCode || null;
          if (!a || !b) return 'missing';
          return a.toLowerCase() === b.toLowerCase() ? 'same' : 'different';
        })(),
      }
    );

    if (showEvRows) {
      specRows.push(
        {
          key: 'batteryKwh',
          label: 'Battery Capacity',
          fieldA: carA.specs?.batteryKwh,
          fieldB: carB.specs?.batteryKwh,
          diff: differences.batteryKwh,
        },
        {
          key: 'chargingArchitecture',
          label: 'Charging Architecture',
          fieldA: carA.specs?.chargingArchitecture,
          fieldB: carB.specs?.chargingArchitecture,
          categorical:
            !carA.specs?.chargingArchitecture?.value || !carB.specs?.chargingArchitecture?.value
              ? 'missing'
              : String(carA.specs.chargingArchitecture.value).toLowerCase() ===
                  String(carB.specs.chargingArchitecture.value).toLowerCase()
                ? 'same'
                : 'different',
        }
      );
    }

    specRows.push(
      { key: 'weightKg', label: 'Curb Weight', fieldA: carA.specs?.weightKg, fieldB: carB.specs?.weightKg, diff: differences.weightKg },
      { key: 'zeroTo100Sec', label: '0–100 km/h', fieldA: carA.specs?.zeroTo100Sec, fieldB: carB.specs?.zeroTo100Sec, diff: differences.zeroTo100Sec },
      { key: 'topSpeedKmh', label: 'Top Speed', fieldA: carA.specs?.topSpeedKmh, fieldB: carB.specs?.topSpeedKmh, diff: differences.topSpeedKmh },
      { key: 'wheelbaseMm', label: 'Wheelbase', fieldA: carA.specs?.wheelbaseMm, fieldB: carB.specs?.wheelbaseMm, diff: differences.wheelbaseMm },
      { key: 'lengthMm', label: 'Length', fieldA: carA.specs?.lengthMm, fieldB: carB.specs?.lengthMm, diff: differences.lengthMm },
      { key: 'widthMm', label: 'Width', fieldA: carA.specs?.widthMm, fieldB: carB.specs?.widthMm, diff: differences.widthMm },
      { key: 'heightMm', label: 'Height', fieldA: carA.specs?.heightMm, fieldB: carB.specs?.heightMm, diff: differences.heightMm }
    );
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-[#3D6A99] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-[#FFD23F]">
            Measured Comparison
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-[#F4F8FC] mt-1">Compare Vehicles</h1>
          <p className="mt-2 text-sm text-[#B7CCE3] max-w-2xl">
            Side-by-side sourced figures with unit-safe differences. Missing or mismatched values are flagged honestly
            rather than estimated.
          </p>
        </div>

        {carA && carB && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
              <span>Swap</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#FFD23F] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#7EE2B8]" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                  <span>Copy share link</span>
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Vehicle Selectors */}
      <section
        aria-label="Select two vehicles to compare"
        className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <VehiclePicker
            label="Vehicle A"
            selectedCar={carA}
            excludedSlug={slugB}
            onSelect={(nextA) => setPair(nextA, slugB || (nextA === 'toyota-corolla-e210' ? 'nissan-skyline-r34' : 'toyota-corolla-e210'))}
          />
          <VehiclePicker
            label="Vehicle B"
            selectedCar={carB}
            excludedSlug={slugA}
            onSelect={(nextB) => setPair(slugA || (nextB === 'toyota-corolla-e210' ? 'nissan-skyline-r34' : 'toyota-corolla-e210'), nextB)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#3D6A99]">
          <span className="text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]">
            Quick pairs:
          </span>
          {QUICK_PAIRS.map((pair) => (
            <button
              key={`${pair.a}-${pair.b}`}
              type="button"
              onClick={() => setPair(pair.a, pair.b)}
              className="min-h-[36px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-xs text-[#F4F8FC] cursor-pointer"
            >
              {pair.label}
            </button>
          ))}
        </div>
      </section>

      {loading && (
        <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
          Loading comparison...
        </p>
      )}

      {error && (
        <div className="p-4 rounded-sm border border-[#FF8A80] bg-[#0F3A66] text-sm text-[#F4F8FC]" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (!carA || !carB) && (
        <div className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-8 text-center space-y-2">
          <p className="text-xl font-display font-bold uppercase text-[#F4F8FC]">Pick two vehicles to compare</p>
          <p className="text-sm text-[#B7CCE3]">
            Search both slots above or select one of the quick pairs to inspect side-by-side sourced specs.
          </p>
        </div>
      )}

      {!loading && !error && carA && carB && (
        <>
          {/* Identity Header Cards */}
          <section aria-label="Compared vehicles" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <VehicleHeaderCard slotLabel="Vehicle A" car={carA} engine={engineA} sources={sources} />
            <VehicleHeaderCard slotLabel="Vehicle B" car={carB} engine={engineB} sources={sources} />
          </section>

          {/* Verified Dimension Overlay */}
          <DimensionOverlay
            cars={[carA, carB]}
            title="Verified Dimension Overlay (B vs A)"
          />

          {/* Comparison Matrix */}
          <section
            aria-label="Specification comparison"
            className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm overflow-visible"
          >
            <div className="hidden md:grid md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_210px] border-b border-[#3D6A99] bg-[#0B2F55] text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3] divide-x divide-[#3D6A99]/50">
              <div className="px-4 py-3">Specification</div>
              <div className="px-4 py-3 text-[#FFD23F]">
                A · {carA.make} {carA.model} ({carA.generation})
              </div>
              <div className="px-4 py-3 text-[#7EE2B8]">
                B · {carB.make} {carB.model} ({carB.generation})
              </div>
              <div className="px-4 py-3 text-right">Difference (B vs A)</div>
            </div>

            <div className="divide-y divide-[#3D6A99]">
              {specRows.map((row) => (
                <div key={row.key} className="px-4 py-3.5 md:p-0">
                  {/* Desktop 4-column row */}
                  <div className="hidden md:grid md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_210px] items-stretch divide-x divide-[#3D6A99]/40">
                    <div className="px-4 py-3.5 flex items-center text-sm font-medium text-[#B7CCE3]">
                      {row.label}
                    </div>
                    <div className="px-4 py-3.5 flex items-center">
                      <ValueCell
                        field={row.fieldA}
                        sources={sources}
                        fieldLabel={`${carA.make} ${carA.model} ${row.label}`}
                        textFallback={row.textA}
                      />
                    </div>
                    <div className="px-4 py-3.5 flex items-center">
                      <ValueCell
                        field={row.fieldB}
                        sources={sources}
                        fieldLabel={`${carB.make} ${carB.model} ${row.label}`}
                        textFallback={row.textB}
                      />
                    </div>
                    <div className="px-4 py-3.5 flex items-center justify-end text-right tabular-nums">
                      <DifferenceCell diff={row.diff} categorical={row.categorical} />
                    </div>
                  </div>

                  {/* Mobile stacked card row (375px safe) */}
                  <div className="md:hidden space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]">
                        {row.label}
                      </span>
                      <DifferenceCell diff={row.diff} categorical={row.categorical} />
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      <div className="p-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1">
                        <span className="block text-[11px] font-mono-telemetry text-[#B7CCE3]">
                          A · {carA.make} {carA.model}
                        </span>
                        <ValueCell
                          field={row.fieldA}
                          sources={sources}
                          fieldLabel={`${carA.make} ${carA.model} ${row.label}`}
                          textFallback={row.textA}
                        />
                      </div>

                      <div className="p-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1">
                        <span className="block text-[11px] font-mono-telemetry text-[#B7CCE3]">
                          B · {carB.make} {carB.model}
                        </span>
                        <ValueCell
                          field={row.fieldB}
                          sources={sources}
                          fieldLabel={`${carB.make} ${carB.model} ${row.label}`}
                          textFallback={row.textB}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Market Notes */}
          {(carA.marketNotes?.length > 0 || carB.marketNotes?.length > 0) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[carA, carB].map((car) =>
                car.marketNotes?.length > 0 ? (
                  <div key={car.slug} className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-2">
                    <h2 className="text-base font-bold uppercase text-[#F4F8FC] inline-flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                      <span>
                        {car.make} {car.model} Notes
                      </span>
                    </h2>
                    <ul className="space-y-1.5 text-xs text-[#B7CCE3]">
                      {car.marketNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div key={car.slug} />
                )
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
