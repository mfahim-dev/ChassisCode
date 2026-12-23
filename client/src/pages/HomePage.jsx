import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck, Zap, Fuel } from 'lucide-react';
import { getCars } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';

export default function HomePage() {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getCars()
      .then((data) => {
        if (active) setCars(data.items || []);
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
  }, []);

  return (
    <div className="space-y-8">
      <section className="border-b border-[#252A34] pb-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F3F4F6] max-w-2xl">
          Every car in the world, and every number shows where it came from.
        </h1>
        <p className="mt-3 text-[#9CA3AF] max-w-2xl text-sm sm:text-base">
          Tap or click any specification badge to inspect its original source, market context, and access date.
          Unverified figures stay honestly marked as <span className="font-mono-telemetry text-[#F3F4F6]">Not verified</span>.
        </p>
      </section>

      {loading && (
        <p className="text-sm font-mono-telemetry text-[#9CA3AF]" role="status">
          Loading verified vehicles...
        </p>
      )}

      {error && (
        <div className="p-4 rounded border border-[#E11D2E]/50 bg-[#E11D2E]/10 text-sm text-[#F3F4F6]" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (
        <section aria-label="Verified vehicles" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cars.map((car) => {
            const detailPath = `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`;
            const yearLabel = `${car.years.start}–${car.years.end || 'Present'}`;
            const powerSpec = car.specs?.power;

            return (
              <article
                key={car.slug}
                className="bg-[#111318] border border-[#252A34] rounded-md p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono-telemetry text-[#9CA3AF]">{yearLabel} · {car.bodyType}</p>
                      <h2 className="text-xl font-bold text-[#F3F4F6] mt-0.5">
                        <Link to={detailPath} className="hover:underline underline-offset-4">
                          {car.make} {car.model}
                        </Link>
                      </h2>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">{car.variant || car.generation}</p>
                    </div>

                    {car.primaryChassisCode && (
                      <Link
                        to={`/c/${car.primaryChassisCode.toLowerCase()}`}
                        className="shrink-0 px-2.5 py-1 bg-[#08090B] border border-[#252A34] hover:border-[#E11D2E] rounded font-mono-telemetry text-xs font-semibold text-[#F3F4F6]"
                        title={`Short link /c/${car.primaryChassisCode.toLowerCase()}`}
                      >
                        {car.primaryChassisCode}
                      </Link>
                    )}
                  </div>

                  <LicensedPhoto photo={car.photos?.[0]} imageHref={detailPath} />

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#252A34] text-xs">
                    <div>
                      <span className="text-[#9CA3AF] block">Output</span>
                      <span className="font-mono-telemetry text-sm text-[#F3F4F6]">
                        {powerSpec?.value !== null && powerSpec?.value !== undefined
                          ? `${powerSpec.value} ${powerSpec.unit || ''}`.trim()
                          : 'Not verified'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9CA3AF] block">Powertrain</span>
                      <span className="font-mono-telemetry text-sm text-[#F3F4F6] inline-flex items-center gap-1">
                        {car.powertrainType === 'EV' ? (
                          <Zap className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                        ) : (
                          <Fuel className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
                        )}
                        {car.engineCode || 'Electric (No ICE)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#252A34]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-[#10B981]">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    {car.level === 'verified' ? 'Verified' : 'Basic'}
                  </span>

                  <Link
                    to={detailPath}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#F3F4F6] hover:text-white min-h-[44px] px-2"
                  >
                    <span>Inspect specs</span>
                    <ArrowUpRight className="w-4 h-4 text-[#E11D2E]" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
