import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, FileCheck2, X } from 'lucide-react';

const TYPE_STYLES = {
  official: 'border-[#7EE2B8]/50 text-[#7EE2B8] bg-[#7EE2B8]/10',
  published: 'border-[#FFD23F]/50 text-[#FFD23F] bg-[#FFD23F]/10',
  community: 'border-[#B7CCE3]/50 text-[#F4F8FC] bg-[#14477A]',
};

const TYPE_LABELS = {
  official: 'Official',
  published: 'Published',
  community: 'Community',
};

export default function SourceBadge({ field, source, fieldLabel }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  if (!field || field.value === null || field.value === undefined) {
    return null;
  }

  const confidence = field.confidence || source?.type || 'official';
  const badgeStyle = TYPE_STYLES[confidence] || TYPE_STYLES.official;
  const badgeLabel = TYPE_LABELS[confidence] || 'Source';

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`View ${badgeLabel} source for ${fieldLabel}`}
        className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors hover:border-[#F4F8FC] ${badgeStyle}`}
      >
        <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{badgeLabel}</span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={`Source details for ${fieldLabel}`}
          className="mt-2 sm:absolute sm:right-0 sm:top-full sm:w-80 z-20 p-4 rounded-sm bg-[#14477A] border border-[#3D6A99] shadow-xl text-left"
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]">
              Source Provenance
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close source details"
              className="p-1 text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {source ? (
            <div className="space-y-2 text-xs">
              <p className="text-sm font-medium text-[#F4F8FC] leading-snug">{source.title}</p>
              <p className="text-[#B7CCE3]">{source.publisher}</p>

              <div className="flex flex-wrap gap-2 pt-1 font-mono-telemetry">
                <span className={`px-2 py-0.5 rounded-sm border ${badgeStyle}`}>{badgeLabel}</span>
                {field.market && (
                  <span className="px-2 py-0.5 rounded-sm border border-[#3D6A99] bg-[#0F3A66] text-[#F4F8FC]">
                    Market: {field.market}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-sm border border-[#3D6A99] bg-[#0F3A66] text-[#B7CCE3]">
                  Accessed {source.dateAccessed}
                </span>
              </div>

              {field.notes && <p className="text-[#B7CCE3] pt-1 border-t border-[#3D6A99]">{field.notes}</p>}

              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-[#F4F8FC] underline decoration-[#FFD23F] underline-offset-4 hover:text-white break-all"
              >
                <span>Open original source</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <p className="text-xs text-[#B7CCE3]">Source metadata unavailable for ID: {field.sourceId}</p>
          )}
        </div>
      )}
    </div>
  );
}
