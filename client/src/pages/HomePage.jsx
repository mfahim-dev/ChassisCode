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
  }, [q, level, make, bodyType, powertrainType, page]);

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
        className="border-b border-[#3D6A99] pb-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-[#FFD23F]">
            Engineering Archive · Verified Specifications &amp; Connections
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-[#F4F8FC] leading-[1.05]">
            Find any car, see how it connects, and meet the people who love it.
          </h1>
          <p className="text-[#B7CCE3] text-sm sm:text-base">
            Every technical figure links to its original source, market context, and access date. Unverified figures
            stay honestly marked as <span className="font-mono-telemetry text-[#F4F8FC]">Not verified</span>.
          </p>
        </div>

        <div className="shrink-0">
          <Link
            to="/compare?cars=toyota-corolla-e210,nissan-skyline-r34"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-[#0F3A66] border border-[#FFD23F] text-sm font-mono-telemetry text-[#F4F8FC] hover:bg-[#14477A] transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
            <span>Compare two vehicles</span>
          </Link>
        </div>
      </section>

      {/* Search & Filters */}
      <section
        data-reveal="hero"
        aria-label="Search and filter vehicles"
        className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2" role="search">
            <label htmlFor="catalog-search" className="sr-only">
              Search make, model, or chassis code
            </label>
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#B7CCE3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search make, model, or chassis code (e.g. bnr-34, corolla)"
                className="w-full min-h-[44px] pl-9 pr-10 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateFilter('q', '');
                  }}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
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
                  className={`min-h-[44px] px-3.5 rounded-sm border text-xs font-mono-telemetry transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14477A] border-[#FFD23F] text-[#F4F8FC]'
                      : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC] hover:border-[#F4F8FC]'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={active ? 'text-[#FFD23F]' : 'text-[#B7CCE3]'}>({tab.count})</span>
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
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3] mb-1"
            >
              Make
            </label>
            <select
              id="filter-make"
              value={make}
              onChange={(e) => updateFilter('make', e.target.value)}
              className="w-full min-h-[44px] px-3 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC]"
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
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3] mb-1"
            >
              Body Type
            </label>
            <select
              id="filter-body-type"
              value={bodyType}
              onChange={(e) => updateFilter('bodyType', e.target.value)}
              className="w-full min-h-[44px] px-3 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC]"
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
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3] mb-1"
            >
              Powertrain
            </label>
            <select
              id="filter-powertrain"
              value={powertrainType}
              onChange={(e) => updateFilter('powertrainType', e.target.value)}
              className="w-full min-h-[44px] px-3 bg-[#0B2F55] border border-[#3D6A99] rounded-sm text-sm text-[#F4F8FC]"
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
              className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-2 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FFD23F]" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Results Telemetry Strip */}
      {!loading && !error && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry text-[#B7CCE3]">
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
        </div>
      )}

      {loading && (
        <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
          Loading vehicles...
        </p>
      )}

      {error && (
        <div className="p-4 rounded-sm border border-[#FF8A80] bg-[#0F3A66] text-sm text-[#F4F8FC]" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && cars.length === 0 && (
        <div className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-8 text-center space-y-3">
          <p className="text-xl font-display font-bold uppercase text-[#F4F8FC]">No matching vehicles found</p>
          <p className="text-sm text-[#B7CCE3]">
            Try a different make, model, or chassis code, or clear your active filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-2 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-[#0B2F55] border border-[#FFD23F] text-sm font-medium text-[#F4F8FC] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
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
            const powerSpec = car.specs?.power;
            const isVerified = car.level === 'verified';
            const powertrainLabel =
              car.powertrainType === 'EV'
                ? 'Electric (No ICE)'
                : car.engineCode || 'Not verified';

            if (!isVerified) {
              const basicPhoto = car.photos?.[0] || null;
              const hasDims = Boolean(car.specs?.lengthMm?.value);
              return (
                <article
                  key={car.slug}
                  className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {basicPhoto && (
                      <LicensedPhoto
                        photo={basicPhoto}
                        imageHref={detailPath}
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      />
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono-telemetry text-[#B7CCE3]">
                          {yearLabel} · {car.bodyType}
                        </p>
                        <h2 className="text-2xl font-bold uppercase text-[#F4F8FC] mt-0.5 truncate">
                          <Link to={detailPath} className="hover:text-[#FFD23F] transition-colors">
                            {car.make} {car.model}
                          </Link>
                        </h2>
                        <p className="text-xs text-[#B7CCE3] mt-0.5">{car.variant || car.generation}</p>
                      </div>

                      <span className="shrink-0 px-2 py-0.5 rounded-sm border border-[#3D6A99] bg-[#0B2F55] font-mono-telemetry text-[11px] text-[#B7CCE3]">
                        {car.generation}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#3D6A99] text-xs">
                      <div>
                        <span className="text-[#B7CCE3] block">{hasDims ? 'Length' : 'Specs'}</span>
                        <span className="font-mono-telemetry text-[#F4F8FC]">
                          {hasDims
                            ? `${car.specs.lengthMm.value.toLocaleString('en-US')} mm`
                            : 'Not verified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#B7CCE3] block">Catalog Source</span>
                        <span className="font-mono-telemetry text-[#F4F8FC]">
                          {basicPhoto ? 'NHTSA + Wikidata' : formatProviderName(car.importSource?.provider)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#3D6A99]">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-[#FFD23F]">
                      <Database className="w-3.5 h-3.5" aria-hidden="true" />
                      {basicPhoto ? 'Basic · Enriched' : 'Basic'}
                    </span>

                    <Link
                      to={detailPath}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#F4F8FC] hover:text-[#FFD23F] min-h-[44px] px-2 transition-colors"
                    >
                      <span>Inspect record</span>
                      <ArrowUpRight className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={car.slug}
                className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono-telemetry text-[#B7CCE3]">
                        {yearLabel} · {car.bodyType}
                      </p>
                      <h2 className="text-2xl font-bold uppercase text-[#F4F8FC] mt-0.5 leading-tight">
                        <Link to={detailPath} className="hover:text-[#FFD23F] transition-colors">
                          {car.make} {car.model}
                        </Link>
                      </h2>
                      <p className="text-xs text-[#B7CCE3] mt-0.5">{car.variant || car.generation}</p>
                    </div>

                    {car.primaryChassisCode && (
                      <Link
                        to={`/c/${car.primaryChassisCode.toLowerCase()}`}
                        className="shrink-0 px-2.5 py-1 bg-[#0B2F55] border border-[#3D6A99] border-l-2 border-l-[#FFD23F] hover:border-[#FFD23F] rounded-sm font-mono-telemetry text-xs font-semibold text-[#F4F8FC]"
                        title={`Short link /c/${car.primaryChassisCode.toLowerCase()}`}
                      >
                        {car.primaryChassisCode}
                      </Link>
                    )}
                  </div>

                  <LicensedPhoto
                    photo={car.photos?.[0]}
                    imageHref={detailPath}
                    record={{
                      title: `${car.make} ${car.model}`,
                      subtitle: car.variant || car.generation,
                      code: car.primaryChassisCode || car.generation,
                      yearLabel,
                      bodyType: car.bodyType,
                      catalogId: car.slug,
                    }}
                  />

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#3D6A99] text-xs">
                    <div>
                      <span className="text-[#B7CCE3] block">Output</span>
                      <span className="font-mono-telemetry text-sm text-[#F4F8FC]">
                        {powerSpec?.value !== null && powerSpec?.value !== undefined
                          ? `${powerSpec.value} ${powerSpec.unit || ''}`.trim()
                          : 'Not verified'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#B7CCE3] block">Powertrain</span>
                      <span className="font-mono-telemetry text-sm text-[#F4F8FC] inline-flex items-center gap-1">
                        {car.powertrainType === 'EV' ? (
                          <Zap className="w-3.5 h-3.5 text-[#7EE2B8]" aria-hidden="true" />
                        ) : (
                          <Fuel className="w-3.5 h-3.5 text-[#B7CCE3]" aria-hidden="true" />
                        )}
                        {powertrainLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#3D6A99]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-[#7EE2B8]">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Verified
                  </span>

                  <Link
                    to={detailPath}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#F4F8FC] hover:text-[#FFD23F] min-h-[44px] px-2 transition-colors"
                  >
                    <span>Inspect dossier</span>
                    <ArrowUpRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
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
          className="pt-4 border-t border-[#3D6A99] flex flex-wrap items-center justify-between gap-3"
        >
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => goToPage(pagination.page - 1)}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-sm text-[#F4F8FC] hover:border-[#FFD23F] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {pageButtons.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-xs font-mono-telemetry text-[#B7CCE3]"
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
                  className={`min-h-[44px] min-w-[44px] px-2.5 rounded-sm border text-xs font-mono-telemetry cursor-pointer ${
                    item === pagination.page
                      ? 'bg-[#14477A] border-[#FFD23F] text-[#F4F8FC] font-semibold'
                      : 'bg-[#0F3A66] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC] hover:border-[#F4F8FC]'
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
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-sm text-[#F4F8FC] hover:border-[#FFD23F] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
