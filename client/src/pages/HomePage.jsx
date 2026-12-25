import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Database,
  Fuel,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { getCars } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import { useGsapReveal } from '../hooks/useGsapReveal.js';

const PAGE_LIMIT = 24;
const SKELETON_CARDS = Array.from({ length: 6 }, (_, i) => i);
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

function formatProviderName(provider) {
  if (provider === 'nhtsa-vpic') return 'NHTSA vPIC';
  if (provider === 'wikidata') return 'Wikidata';
  return provider || 'Catalog import';
}

function formatPowertrainOption(value) {
  if (value === 'Unknown') return 'Not verified';
  return value;
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const items = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push('ellipsis');
    }
    items.push(sorted[i]);
  }
  return items;
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const level = searchParams.get('level') || '';
  const make = searchParams.get('make') || '';
  const bodyType = searchParams.get('bodyType') || '';
  const powertrainType = searchParams.get('powertrainType') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(q);
  const [cars, setCars] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [facets, setFacets] = useState({
    makes: [],
    bodyTypes: [],
    powertrainTypes: [],
    counts: { total: 0, verified: 0, basic: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const resultsRef = useRef(null);

  useEffect(() => {
    document.title = 'ChassisCode — Automotive Engineering Archive';
  }, []);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === q) return undefined;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('q', trimmed);
      } else {
        next.delete('q');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, q, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getCars({ q, level, make, bodyType, powertrainType, page, limit: PAGE_LIMIT })
      .then((data) => {
        if (!active) return;
        setCars(data.items || []);
        if (data.pagination) setPagination(data.pagination);
        if (data.facets) setFacets(data.facets);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load vehicles');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, level, make, bodyType, powertrainType, page, retryCount]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    const clamped = Math.max(1, Math.min(pagination.totalPages, nextPage));
    const next = new URLSearchParams(searchParams);
    if (clamped <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(clamped));
    }
    setSearchParams(next);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    const next = new URLSearchParams(searchParams);
    if (trimmed) {
      next.set('q', trimmed);
    } else {
      next.delete('q');
    }
    next.delete('page');
    setSearchParams(next);
  }

  function resetAllFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(q || level || make || bodyType || powertrainType);
  const pageButtons = useMemo(
    () => buildPageNumbers(pagination.page, pagination.totalPages),
    [pagination.page, pagination.totalPages]
  );

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.total, pagination.page * pagination.limit);

  const containerRef = useRef(null);
  useGsapReveal(containerRef, []);

  return (
    <div ref={containerRef} className="space-y-8">
      <section
        data-reveal="hero"
        className="border-b border-bp-line pb-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold">
            Engineering Archive · Verified Specifications &amp; Lineage
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-bp-ink leading-[1.05]">
            Source-verified chassis codes, specs, and model lineage.
          </h1>
          <p className="text-bp-muted text-sm sm:text-base">
            Every technical figure links to its original source, market context, and access date. Unverified figures
            stay honestly marked as <span className="font-mono-telemetry text-bp-ink">Not verified</span>.
          </p>
        </div>

        <div className="shrink-0">
          <Link
            to="/compare?cars=toyota-corolla-e210,nissan-skyline-r34"
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-panel border border-bp-gold text-sm font-mono-telemetry text-bp-ink hover:bg-bp-panel-elevated transition-colors ${FOCUS_RING}`}
          >
            <ArrowLeftRight className="w-4 h-4 text-bp-gold shrink-0" aria-hidden="true" />
            <span>Compare Corolla E210 vs. Skyline R34</span>
          </Link>
        </div>
      </section>

      {/* Search & Filters */}
      <section
        data-reveal="hero"
        aria-label="Search and filter vehicles"
        className="bg-bp-panel border border-bp-line rounded-sm p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2" role="search">
            <label htmlFor="catalog-search" className="sr-only">
              Search make, model, or chassis code
            </label>
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-bp-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search make, model, or chassis code (e.g. bnr-34, corolla)"
                className={`w-full min-h-[44px] pl-9 pr-12 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted ${FOCUS_RING}`}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateFilter('q', '');
                  }}
                  aria-label="Clear search"
                  className={`absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-bp-muted hover:text-bp-ink rounded-sm cursor-pointer ${FOCUS_RING}`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </form>

          {/* Coverage Level Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by coverage level">
            {[
              { value: '', label: 'All', count: facets.counts.total },
              { value: 'verified', label: 'Verified', count: facets.counts.verified },
              { value: 'basic', label: 'Basic', count: facets.counts.basic },
            ].map((tab) => {
              const active = level === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => updateFilter('level', tab.value)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 rounded-sm border text-xs font-mono-telemetry transition-colors cursor-pointer ${FOCUS_RING} ${
                    active
                      ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink'
                      : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={active ? 'text-bp-gold' : 'text-bp-muted'}>({tab.count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Attribute Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label
              htmlFor="filter-make"
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1"
            >
              Make
            </label>
            <select
              id="filter-make"
              value={make}
              onChange={(e) => updateFilter('make', e.target.value)}
              className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
            >
              <option value="">All makes</option>
              {facets.makes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-body-type"
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1"
            >
              Body Type
            </label>
            <select
              id="filter-body-type"
              value={bodyType}
              onChange={(e) => updateFilter('bodyType', e.target.value)}
              className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
            >
              <option value="">All body types</option>
              {facets.bodyTypes.map((bt) => (
                <option key={bt} value={bt}>
                  {bt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-powertrain"
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1"
            >
              Powertrain
            </label>
            <select
              id="filter-powertrain"
              value={powertrainType}
              onChange={(e) => updateFilter('powertrainType', e.target.value)}
              className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
            >
              <option value="">All powertrains</option>
              {facets.powertrainTypes.map((pt) => (
                <option key={pt} value={pt}>
                  {formatPowertrainOption(pt)}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className={`min-h-[44px] px-3.5 inline-flex items-center justify-center gap-2 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors cursor-pointer ${FOCUS_RING}`}
            >
              <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Results Telemetry Strip */}
      <div
        ref={resultsRef}
        aria-live="polite"
        className="scroll-mt-20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry text-bp-muted"
      >
        {!loading && !error && (
          <>
            <p>
              {pagination.total === 0
                ? '0 matching vehicles'
                : `Showing ${rangeStart}–${rangeEnd} of ${pagination.total} vehicles`}
            </p>
            {pagination.totalPages > 1 && (
              <p>
                Page {pagination.page} of {pagination.totalPages}
              </p>
            )}
          </>
        )}
      </div>

      {loading && (
        <section
          aria-label="Loading vehicle catalog"
          role="status"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <span className="sr-only">Loading vehicles...</span>
          {SKELETON_CARDS.map((idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="bg-bp-panel border border-bp-line rounded-sm p-4 flex flex-col justify-between gap-4 animate-pulse"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="h-3 w-28 rounded-sm bg-bp-panel-elevated" />
                    <div className="h-7 w-44 rounded-sm bg-bp-panel-elevated" />
                    <div className="h-3 w-32 rounded-sm bg-bp-ground" />
                  </div>
                  <div className="h-9 w-16 rounded-sm bg-bp-ground border border-bp-line" />
                </div>
                <div className="aspect-[16/10] w-full rounded-sm bg-bp-ground border border-bp-line" />
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-bp-line">
                  <div className="space-y-1.5">
                    <div className="h-3 w-14 rounded-sm bg-bp-ground" />
                    <div className="h-4 w-24 rounded-sm bg-bp-panel-elevated" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-16 rounded-sm bg-bp-ground" />
                    <div className="h-4 w-24 rounded-sm bg-bp-panel-elevated" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-bp-line">
                <div className="h-4 w-20 rounded-sm bg-bp-ground" />
                <div className="h-4 w-28 rounded-sm bg-bp-panel-elevated" />
              </div>
            </div>
          ))}
        </section>
      )}

      {error && (
        <div
          className="p-4 rounded-sm border border-[#FF8A80] bg-bp-panel text-sm text-bp-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className={`shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && cars.length === 0 && (
        <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center space-y-3">
          <p className="text-xl font-display font-bold uppercase text-bp-ink">No matching vehicles found</p>
          <p className="text-sm text-bp-muted">
            Try a different make, model, or chassis code, or clear your active filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className={`mt-2 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-gold text-sm font-medium text-bp-ink hover:bg-bp-panel-elevated transition-colors cursor-pointer ${FOCUS_RING}`}
            >
              <RotateCcw className="w-4 h-4 text-bp-gold" aria-hidden="true" />
              <span>Clear search &amp; filters</span>
            </button>
          )}
        </div>
      )}

      {!loading && !error && cars.length > 0 && (
        <section aria-label="Vehicle catalog" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cars.map((car) => {
            const detailPath = `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`;
            const yearLabel =
              car.years.end && car.years.end === car.years.start
                ? `${car.years.start}`
                : `${car.years.start}–${car.years.end || 'Present'}`;
            const fullTitle = `${car.make} ${car.model}`;
            const powerSpec = car.specs?.power;
            const isVerified = car.level === 'verified';
            const basicPhoto = car.photos?.[0] || null;
            const hasDims = Boolean(car.specs?.lengthMm?.value);
            const powertrainLabel =
              car.powertrainType === 'EV'
                ? 'Electric (No ICE)'
                : car.engineCode || 'Not verified';

            return (
              <article
                key={car.slug}
                className="bg-bp-panel border border-bp-line hover:border-bp-line-control hover:bg-bp-panel-elevated/30 transition-colors rounded-sm p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Unified Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-telemetry text-bp-muted">
                        {yearLabel} · {car.bodyType}
                      </p>
                      <h2
                        title={fullTitle}
                        className="text-2xl font-bold uppercase text-bp-ink mt-0.5 leading-tight break-words"
                      >
                        <Link
                          to={detailPath}
                          className={`hover:text-bp-gold transition-colors rounded-sm ${FOCUS_RING}`}
                        >
                          {fullTitle}
                        </Link>
                      </h2>
                      <p className="text-xs text-bp-muted mt-0.5">{car.variant || car.generation}</p>
                    </div>

                    {isVerified && car.primaryChassisCode ? (
                      <Link
                        to={`/c/${car.primaryChassisCode.toLowerCase()}`}
                        className={`shrink-0 min-h-[44px] px-2.5 inline-flex items-center bg-bp-ground border border-bp-line-control border-l-2 border-l-bp-gold hover:border-bp-gold rounded-sm font-mono-telemetry text-xs font-semibold text-bp-ink transition-colors ${FOCUS_RING}`}
                        title={`Short link /c/${car.primaryChassisCode.toLowerCase()}`}
                      >
                        {car.primaryChassisCode}
                      </Link>
                    ) : (
                      <span className="shrink-0 px-2 py-1 rounded-sm border border-bp-line bg-bp-ground font-mono-telemetry text-[11px] text-bp-muted">
                        {car.generation}
                      </span>
                    )}
                  </div>

                  {/* Unified 16:10 Media */}
                  <LicensedPhoto
                    photo={basicPhoto}
                    imageHref={detailPath}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    record={{
                      title: fullTitle,
                      subtitle: car.variant || car.generation,
                      code: car.primaryChassisCode || car.generation,
                      yearLabel,
                      bodyType: car.bodyType,
                      catalogId: car.slug,
                    }}
                  />

                  {/* Unified Key Specs */}
                  {isVerified ? (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-bp-line text-xs">
                      <div>
                        <span className="text-bp-muted block">Output</span>
                        <span className="font-mono-telemetry text-sm text-bp-ink">
                          {powerSpec?.value !== null && powerSpec?.value !== undefined
                            ? `${powerSpec.value} ${powerSpec.unit || ''}`.trim()
                            : 'Not verified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-bp-muted block">Powertrain</span>
                        <span className="font-mono-telemetry text-sm text-bp-ink inline-flex items-center gap-1">
                          {car.powertrainType === 'EV' ? (
                            <Zap className="w-3.5 h-3.5 text-bp-mint shrink-0" aria-hidden="true" />
                          ) : (
                            <Fuel className="w-3.5 h-3.5 text-bp-muted shrink-0" aria-hidden="true" />
                          )}
                          <span>{powertrainLabel}</span>
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-bp-line text-xs">
                      <div>
                        <span className="text-bp-muted block">{hasDims ? 'Length' : 'Specs'}</span>
                        <span className="font-mono-telemetry text-sm text-bp-ink">
                          {hasDims
                            ? `${car.specs.lengthMm.value.toLocaleString('en-US')} mm`
                            : 'Not verified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-bp-muted block">Catalog Source</span>
                        <span className="font-mono-telemetry text-sm text-bp-ink">
                          {basicPhoto ? 'NHTSA + Wikidata' : formatProviderName(car.importSource?.provider)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Unified Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-bp-line">
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-bp-mint">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-bp-gold">
                      <Database className="w-3.5 h-3.5" aria-hidden="true" />
                      {basicPhoto ? 'Basic · Enriched' : 'Basic'}
                    </span>
                  )}

                  <Link
                    to={detailPath}
                    className={`inline-flex items-center gap-1 text-sm font-medium text-bp-ink hover:text-bp-gold min-h-[44px] px-2 rounded-sm transition-colors ${FOCUS_RING}`}
                  >
                    <span>{isVerified ? 'Inspect dossier' : 'Inspect record'}</span>
                    <ArrowUpRight
                      className={`w-4 h-4 ${isVerified ? 'text-bp-gold' : 'text-bp-muted'}`}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Pagination */}
      {!loading && !error && pagination.totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="pt-4 border-t border-bp-line flex flex-wrap items-center justify-between gap-3"
        >
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => goToPage(pagination.page - 1)}
            className={`min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-sm bg-bp-panel border border-bp-line-control text-sm text-bp-ink hover:border-bp-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {pageButtons.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-xs font-mono-telemetry text-bp-muted"
                  aria-hidden="true"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToPage(item)}
                  aria-current={item === pagination.page ? 'page' : undefined}
                  className={`min-h-[44px] min-w-[44px] px-2.5 rounded-sm border text-xs font-mono-telemetry transition-colors cursor-pointer ${FOCUS_RING} ${
                    item === pagination.page
                      ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink font-semibold'
                      : 'bg-bp-panel border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => goToPage(pagination.page + 1)}
            className={`min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-sm bg-bp-panel border border-bp-line-control text-sm text-bp-ink hover:border-bp-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
