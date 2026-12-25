import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ImageOff, ShieldCheck } from 'lucide-react';

const CATEGORY_LABELS = {
  hero: 'Hero',
  identity: 'Identity',
  exterior: 'Exterior',
  interior: 'Interior',
  engine: 'Engine',
  diagram: 'Diagram',
  community: 'Community',
};

function CornerTicks() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-10"
      viewBox="0 0 160 100"
      preserveAspectRatio="none"
    >
      <path
        d="M4 11 V4 H11 M156 11 V4 H149 M4 89 V96 H11 M156 89 V96 H149"
        fill="none"
        stroke="#F4F8FC"
        strokeOpacity="0.35"
        strokeWidth="0.9"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function TechnicalRecordPlate({ record, statusLabel = 'No verified photograph yet' }) {
  const title = record?.title || 'Unphotographed Catalog Record';
  const subtitle = record?.subtitle || '';
  const metaParts = [record?.yearLabel, record?.bodyType].filter(Boolean);

  return (
    <div className="relative aspect-[16/10] w-full rounded-sm bg-[#0B2F55] border border-[#3D6A99] overflow-hidden p-5 sm:p-7 flex flex-col justify-between">
      <CornerTicks />

      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-telemetry">
        <span className="text-[#FFD23F] uppercase tracking-wider">Technical Record Plate</span>
        {record?.code && (
          <span className="px-2 py-0.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-[#F4F8FC]">
            {record.code}
          </span>
        )}
      </div>

      <div className="my-auto py-2 space-y-1">
        <p className="text-lg sm:text-2xl font-bold uppercase text-[#F4F8FC] leading-tight truncate">
          {title}
        </p>
        {subtitle && <p className="text-xs text-[#B7CCE3] truncate">{subtitle}</p>}
        {metaParts.length > 0 && (
          <p className="text-xs font-mono-telemetry text-[#B7CCE3]">{metaParts.join(' · ')}</p>
        )}
      </div>

      <div className="pt-2.5 border-t border-[#3D6A99]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-telemetry text-[#B7CCE3]">
        <span>{statusLabel}</span>
        {record?.catalogId && <span className="text-[#F4F8FC]">ID: {record.catalogId}</span>}
      </div>
    </div>
  );
}

function toCommonsFullResUrl(url) {
  if (!url || !url.includes('upload.wikimedia.org/wikipedia/commons/thumb/')) return '';
  return url.replace('/commons/thumb/', '/commons/').replace(/\/[^/]+$/, '');
}

export default function LicensedPhoto({
  photo,
  priority = false,
  imageHref = '',
  sizes = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw',
  showCategoryBadge = false,
  record = null,
}) {
  const [fallbackForUrl, setFallbackForUrl] = useState('');
  const [failedUrl, setFailedUrl] = useState('');

  // Never display an unverified or pending image as an official vehicle reference
  const isVerifiedPhoto =
    Boolean(photo?.url) && (!photo.verificationStatus || photo.verificationStatus === 'verified');

  if (!isVerifiedPhoto) {
    const statusLabel =
      photo && photo.verificationStatus && photo.verificationStatus !== 'verified'
        ? 'Photo pending verification'
        : 'No verified photograph yet';

    const plate = <TechnicalRecordPlate record={record} statusLabel={statusLabel} />;
    return imageHref ? (
      <Link to={imageHref} className="block group">
        {plate}
      </Link>
    ) : (
      plate
    );
  }

  const fullResFallback = toCommonsFullResUrl(photo.url);
  const usingFallback = fallbackForUrl === photo.url && Boolean(fullResFallback);
  const activeSrc = usingFallback ? fullResFallback : photo.url;
  const failed = failedUrl === photo.url;
  const altText = photo.alt || photo.caption || record?.title || 'Verified vehicle photograph';
  const focalPoint = photo.focalPoint || '50% 58%';
  const sourceLabel = photo.sourceName || 'Wikimedia Commons';
  const categoryLabel = CATEGORY_LABELS[photo.category] || '';

  function handleImageError() {
    if (!usingFallback && fullResFallback) {
      setFallbackForUrl(photo.url);
    } else {
      setFailedUrl(photo.url);
    }
  }

  const imageBox = (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-[#3D6A99]"
      style={{ backgroundColor: photo.dominantColor || '#0B2F55' }}
    >
      <CornerTicks />

      {showCategoryBadge && categoryLabel && (
        <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#0B2F55]/90 border border-[#3D6A99] text-[10px] font-mono-telemetry uppercase tracking-wider text-[#F4F8FC]">
          <ShieldCheck className="w-3 h-3 text-[#7EE2B8]" aria-hidden="true" />
          {categoryLabel}
        </span>
      )}

      {!failed ? (
        <img
          src={activeSrc}
          alt={altText}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onError={handleImageError}
          style={{ objectPosition: focalPoint }}
          className={`w-full h-full object-cover ${
            imageHref ? 'transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transform-none' : ''
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-[#B7CCE3] p-4 text-center">
          <ImageOff className="w-5 h-5" aria-hidden="true" />
          <span>Image unavailable ({altText})</span>
        </div>
      )}
    </div>
  );

  return (
    <figure className="w-full">
      {imageHref ? (
        <Link to={imageHref} className="block group">
          {imageBox}
        </Link>
      ) : (
        imageBox
      )}

      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#B7CCE3]">
        <span>
          Photo: {photo.author} ·{' '}
          {photo.licenseUrl ? (
            <a
              href={photo.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-telemetry text-[#F4F8FC] hover:text-[#FFD23F] underline decoration-[#3D6A99] underline-offset-4"
            >
              {photo.license}
            </a>
          ) : (
            <span className="font-mono-telemetry text-[#F4F8FC]">{photo.license}</span>
          )}
        </span>
        {photo.pageUrl && (
          <a
            href={photo.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#F4F8FC] underline decoration-[#3D6A99] hover:decoration-[#FFD23F] underline-offset-4"
          >
            <span>{sourceLabel}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </figcaption>
    </figure>
  );
}
