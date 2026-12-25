import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Globe, Lock } from 'lucide-react';
import { getPublicGarage } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const STATUS_META = {
  owned: { label: 'Owned', badgeClass: 'border-bp-mint/50 bg-bp-mint/10 text-bp-mint' },
  previous: { label: 'Previously Owned', badgeClass: 'border-bp-line-control bg-bp-ground text-bp-ink' },
  dream: { label: 'Dream Car', badgeClass: 'border-bp-gold/50 bg-bp-gold/10 text-bp-gold' },
  saved: { label: 'Saved', badgeClass: 'border-bp-line-control bg-bp-panel-elevated text-bp-muted' },
};

function formatYearRange(years) {
  if (!years?.start) return 'Years not verified';
  if (years.end && years.end === years.start) return String(years.start);
  return `${years.start}–${years.end || 'Present'}`;
}

export default function PublicGaragePage() {
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getPublicGarage(username)
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Public garage not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  usePageMeta({
    title: data?.owner
      ? `${data.owner.displayName}'s Garage (@${data.owner.username}) — ChassisCode`
      : loading
        ? 'Shared Garage — ChassisCode'
        : 'Garage Unavailable — ChassisCode',
    description: data?.owner
      ? `Public automotive collection shared by @${data.owner.username} on ChassisCode.`
      : 'View a shared enthusiast garage on ChassisCode.',
    canonicalPath: `/garage/u/${username}`,
  });

  const items = useMemo(() => data?.items || [], [data]);
  const filtered = useMemo(() => {
    if (statusFilter === 'all') return items;
    return items.filter((item) => item.status === statusFilter);
  }, [items, statusFilter]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse motion-reduce:animate-none" role="status">
        <div className="h-10 w-64 bg-bp-panel rounded-sm" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-72 bg-bp-panel border border-bp-line rounded-sm" />
          <div className="h-72 bg-bp-panel border border-bp-line rounded-sm" />
        </div>
        <span className="sr-only">Loading shared garage...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <section className="max-w-xl mx-auto py-12">
        <div className="bg-bp-panel border border-bp-line rounded-sm p-6 sm:p-8 space-y-4">
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold flex items-center gap-2">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Private or Not Found</span>
          </p>
          <h1 className="text-3xl font-bold uppercase text-bp-ink">Garage unavailable</h1>
          <p className="text-sm text-bp-muted">
            {error || 'This garage either does not exist or its owner has kept it private.'}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/"
              className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-xs font-mono-telemetry uppercase text-bp-ink hover:bg-bp-ground ${FOCUS_RING}`}
            >
              Explore catalog
            </Link>
            <Link
              to="/garage"
              className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry uppercase text-bp-ink ${FOCUS_RING}`}
            >
              Open My Garage
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className={`inline-flex items-center gap-2 text-sm text-bp-muted hover:text-bp-ink min-h-[44px] rounded-sm ${FOCUS_RING}`}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Explore catalog</span>
        </Link>
        <Link
          to="/garage"
          className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink ${FOCUS_RING}`}
        >
          <span>My Garage</span>
        </Link>
      </div>

      <header className="border-b border-bp-line pb-5 space-y-2">
        <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-mint flex items-center gap-2">
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            Public Shared Garage · @{data.owner.username} · {items.length}{' '}
            {items.length === 1 ? 'Vehicle' : 'Vehicles'}
          </span>
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold uppercase text-bp-ink">
          {data.owner.displayName}&apos;s Garage
        </h1>
      </header>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
        {[
          { key: 'all', label: 'All' },
          { key: 'owned', label: 'Owned' },
          { key: 'previous', label: 'Previously Owned' },
          { key: 'dream', label: 'Dream Car' },
          { key: 'saved', label: 'Saved' },
        ].map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              aria-pressed={active}
              className={`min-h-[44px] px-3.5 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer ${FOCUS_RING} ${
                active
                  ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink'
                  : 'bg-bp-panel border-bp-line text-bp-muted hover:text-bp-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center">
          <p className="text-sm text-bp-muted">No vehicles listed in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item) => {
            const car = item.car;
            const statusInfo = STATUS_META[item.status] || STATUS_META.saved;
            const dossierUrl = car
              ? `/cars/${encodeURIComponent(car.makeSlug)}/${encodeURIComponent(car.modelSlug)}/${encodeURIComponent(car.generationSlug)}`
              : '/';

            return (
              <article
                key={item.id}
                className="bg-bp-panel border border-bp-line rounded-sm overflow-hidden flex flex-col"
              >
                {car && (
                  <Link to={dossierUrl} className={`block ${FOCUS_RING}`}>
                    <LicensedPhoto
                      photo={car.photo}
                      alt={`${car.make} ${car.model} ${car.generation}`}
                      recordPlate={{
                        title: `${car.make} ${car.model}`,
                        subtitle: car.variant || car.generation,
                        code: car.primaryChassisCode || car.generation,
                        yearLabel: formatYearRange(car.years),
                        bodyType: car.bodyType,
                        catalogId: car.slug,
                      }}
                      compact
                    />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted">
                          {car ? `${formatYearRange(car.years)} · ${car.bodyType}` : item.carSlug}
                          {car?.primaryChassisCode ? ` · ${car.primaryChassisCode}` : ''}
                        </p>
                        <h2 className="font-display text-2xl font-bold uppercase text-bp-ink leading-tight">
                          {car ? (
                            <Link to={dossierUrl} className={`hover:text-bp-gold transition-colors rounded-sm ${FOCUS_RING}`}>
                              {car.make} {car.model} {car.generation}
                            </Link>
                          ) : (
                            item.carSlug
                          )}
                        </h2>
                        {item.nickname && (
                          <p className="text-xs font-mono-telemetry text-bp-gold mt-0.5">
                            &ldquo;{item.nickname}&rdquo;
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-mono-telemetry uppercase px-2.5 py-1 rounded-sm border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    {item.ownershipYears && (
                      <p className="text-xs font-mono-telemetry text-bp-ink">
                        Ownership: {item.ownershipYears}
                      </p>
                    )}

                    {item.notes && (
                      <p className="text-sm text-bp-ink/90 whitespace-pre-wrap border-l-2 border-bp-line-control pl-3">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  {car && (
                    <div className="border-t border-bp-line/70 pt-3 flex items-center gap-2">
                      <Link
                        to={`/compare?cars=${encodeURIComponent(car.slug)}`}
                        className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink ${FOCUS_RING}`}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                        <span>Compare</span>
                      </Link>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
