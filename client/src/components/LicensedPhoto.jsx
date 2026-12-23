import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ImageOff } from 'lucide-react';

export default function LicensedPhoto({ photo, priority = false, imageHref = '' }) {
  const [failed, setFailed] = useState(false);

  if (!photo) {
    return (
      <div className="aspect-[16/9] w-full rounded bg-[#111318] border border-[#252A34] flex flex-col items-center justify-center gap-2 text-xs text-[#9CA3AF]">
        <ImageOff className="w-5 h-5" aria-hidden="true" />
        <span>No licensed photo verified yet</span>
      </div>
    );
  }

  const imageBox = (
    <div
      className="aspect-[16/9] w-full overflow-hidden rounded border border-[#252A34]"
      style={{ backgroundColor: photo.dominantColor || '#111318' }}
    >
      {!failed ? (
        <img
          src={photo.url}
          alt={photo.alt}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-[#9CA3AF] p-4 text-center">
          <ImageOff className="w-5 h-5" aria-hidden="true" />
          <span>Image unavailable ({photo.alt})</span>
        </div>
      )}
    </div>
  );

  return (
    <figure className="w-full">
      {imageHref ? (
        <Link to={imageHref} className="block">
          {imageBox}
        </Link>
      ) : (
        imageBox
      )}

      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CA3AF]">
        <span>
          Photo: {photo.author} · <span className="font-mono-telemetry text-[#F3F4F6]">{photo.license}</span>
        </span>
        {photo.pageUrl && (
          <a
            href={photo.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#F3F4F6] underline underline-offset-4"
          >
            <span>Wikimedia Commons</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </figcaption>
    </figure>
  );
}
