import { useEffect, useRef, useState } from 'react';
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

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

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

function TechnicalRecordPlate({
  record,
  statusLabel = 'No verified photograph yet',
  interactive = false,
}) {
  const title = record?.title || 'Unphotographed Catalog Record';
  const subtitle = record?.subtitle || '';
  const metaParts = [record?.yearLabel, record?.bodyType].filter(Boolean);

  return (
    <div
      className={`relative aspect-[16/10] w-full rounded-sm bg-bp-ground border border-bp-line overflow-hidden p-5 sm:p-7 flex flex-col justify-between transition-colors ${
        interactive ? 'group-hover:border-bp-gold group-focus-visible:border-bp-gold' : ''
      }`}
    >
      <CornerTicks />

      <div className="flex items-center justify-between gap-2 text-xs font-mono-telemetry">
        <span className="text-bp-gold uppercase tracking-wider">Technical Record Plate</span>
        {record?.code && (
          <span className="px-2 py-0.5 rounded-sm bg-bp-panel border border-bp-line text-bp-ink">
            {record.code}
          </span>
        )}
      </div>

      <div className="my-auto py-2 space-y-1">
        <p className="text-lg sm:text-2xl font-bold uppercase text-bp-ink leading-tight truncate">
          {title}
        </p>
        {subtitle && <p className="text-xs text-bp-muted truncate">{subtitle}</p>}
        {metaParts.length > 0 && (
          <p className="text-xs font-mono-telemetry text-bp-muted">{metaParts.join(' · ')}</p>
        )}
      </div>

      <div className="pt-2.5 border-t border-bp-line/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry text-bp-muted">
        <span>{statusLabel}</span>
        {record?.catalogId && <span className="text-bp-ink">ID: {record.catalogId}</span>}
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
  const [loadedSrc, setLoadedSrc] = useState('');
  const imgRef = useRef(null);

  // Never display an unverified or pending image as an official vehicle reference
  const isVerifiedPhoto =
    Boolean(photo?.url) && (!photo.verificationStatus || photo.verificationStatus === 'verified');

  const fullResFallback = isVerifiedPhoto ? toCommonsFullResUrl(photo.url) : '';
  const usingFallback = isVerifiedPhoto && fallbackForUrl === photo.url && Boolean(fullResFallback);
  const activeSrc = isVerifiedPhoto ? (usingFallback ? fullResFallback : photo.url) : '';

  useEffect(() => {
    if (!activeSrc) return;
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setLoadedSrc(activeSrc);
    }
  }, [activeSrc]);

  if (!isVerifiedPhoto) {
    const statusLabel =
      photo && photo.verificationStatus && photo.verificationStatus !== 'verified'
        ? 'Photo pending verification'
        : 'No verified photograph yet';

    const plate = (
      <TechnicalRecordPlate
        record={record}
        statusLabel={statusLabel}
        interactive={Boolean(imageHref)}
      />
    );
    return imageHref ? (
      <Link to={imageHref} className={`block group rounded-sm ${FOCUS_RING}`}>
        {plate}
      </Link>
    ) : (
      plate
    );
  }

  const failed = failedUrl === photo.url;
  const isLoaded = loadedSrc === activeSrc;
  const altText = photo.alt || photo.caption || record?.title || 'Verified vehicle photograph';
  const showCaption =
    Boolean(photo.caption) &&
    Boolean(photo.alt) &&
    photo.caption.trim().toLowerCase() !== photo.alt.trim().toLowerCase();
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
      className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-bp-line"
      style={{ backgroundColor: photo.dominantColor || '#0B2F55' }}
    >
      <CornerTicks />

      {showCategoryBadge && categoryLabel && (
        <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-bp-ground/90 border border-bp-line text-xs font-mono-telemetry uppercase tracking-wider text-bp-ink">
          <ShieldCheck className="w-3 h-3 text-bp-mint" aria-hidden="true" />
          {categoryLabel}
        </span>
      )}

      {!failed && !isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-bp-panel-elevated/45 animate-pulse motion-reduce:animate-none"
        />
      )}

      {!failed ? (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={altText}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setLoadedSrc(activeSrc)}
          onError={handleImageError}
          style={{ objectPosition: focalPoint }}
          className={`w-full h-full object-cover transition-opacity duration-300 motion-reduce:transition-none ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${
            imageHref
              ? 'transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transform-none'
              : ''
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-bp-muted p-4 text-center">
          <ImageOff className="w-5 h-5" aria-hidden="true" />
          <span>Image unavailable ({altText})</span>
        </div>
      )}
    </div>
  );

  return (
    <figure className="w-full">
      {imageHref ? (
        <Link to={imageHref} className={`block group rounded-sm ${FOCUS_RING}`}>
          {imageBox}
        </Link>
      ) : (
        imageBox
      )}

      <figcaption className="mt-2 space-y-1 text-xs text-bp-muted">
        {showCaption && <p className="text-bp-ink">{photo.caption}</p>}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span>
            Photo: {photo.author} ·{' '}
            {photo.licenseUrl ? (
              <a
                href={photo.licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center py-1 px-1 -mx-1 rounded-sm font-mono-telemetry text-bp-ink hover:text-bp-gold underline decoration-bp-line underline-offset-4 transition-colors ${FOCUS_RING}`}
              >
                {photo.license}
              </a>
            ) : (
              <span className="font-mono-telemetry text-bp-ink">{photo.license}</span>
            )}
          </span>
          {photo.pageUrl && (
            <a
              href={photo.pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 py-1 px-1.5 -mx-1.5 rounded-sm hover:text-bp-ink underline decoration-bp-line hover:decoration-bp-gold underline-offset-4 transition-colors ${FOCUS_RING}`}
            >
              <span>{sourceLabel}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
