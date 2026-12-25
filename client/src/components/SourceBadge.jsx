import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion as Motion } from 'motion/react';
import { ExternalLink, FileCheck2, X } from 'lucide-react';

const TYPE_STYLES = {
  official: 'border-bp-mint/50 text-bp-mint bg-bp-mint/10',
  published: 'border-bp-gold/50 text-bp-gold bg-bp-gold/10',
  community: 'border-bp-muted/50 text-bp-ink bg-bp-panel-elevated',
};

const TYPE_LABELS = {
  official: 'Official',
  published: 'Published',
  community: 'Community',
};

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

export default function SourceBadge({ field, source, fieldLabel }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const closeButtonRef = useRef(null);

  const closePanel = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    closeButtonRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel(true);
      }
    }

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        closePanel(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, closePanel]);

  if (!field || field.value === null || field.value === undefined) {
    return null;
  }

  const confidence = field.confidence || source?.type || 'official';
  const badgeStyle = TYPE_STYLES[confidence] || TYPE_STYLES.official;
  const badgeLabel = TYPE_LABELS[confidence] || 'Source';

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? closePanel(true) : setOpen(true))}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`View ${badgeLabel} source for ${fieldLabel}`}
        className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors hover:border-bp-ink ${badgeStyle} ${FOCUS_RING}`}
      >
        <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{badgeLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <Motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 z-40 bg-bp-ground/70 backdrop-blur-[1px] sm:hidden"
              aria-hidden="true"
              onClick={() => closePanel(true)}
            />
            <Motion.div
              key="panel"
              id={panelId}
              role="dialog"
              aria-label={`Source details for ${fieldLabel}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="fixed inset-x-3 bottom-3 z-50 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-80 p-4 rounded-md bg-bp-panel border border-bp-line-control shadow-2xl shadow-black/80 backdrop-blur-md text-left"
            >
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-muted">
                Source Provenance
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => closePanel(true)}
                aria-label="Close source details"
                className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 -my-2 rounded-sm text-bp-muted hover:text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {source ? (
              <div className="space-y-2 text-xs">
                <p className="text-sm font-medium text-bp-ink leading-snug">{source.title}</p>
                {source.publisher && <p className="text-bp-muted">{source.publisher}</p>}

                <div className="flex flex-wrap gap-2 pt-1 font-mono-telemetry">
                  <span className={`px-2 py-0.5 rounded-sm border ${badgeStyle}`}>{badgeLabel}</span>
                  {field.market && (
                    <span className="px-2 py-0.5 rounded-sm border border-bp-line bg-bp-panel text-bp-ink">
                      Market: {field.market}
                    </span>
                  )}
                  {source.dateAccessed && (
                    <span className="px-2 py-0.5 rounded-sm border border-bp-line bg-bp-panel text-bp-muted">
                      Accessed {source.dateAccessed}
                    </span>
                  )}
                </div>

                {field.notes && (
                  <p className="text-bp-muted pt-2 border-t border-bp-line leading-relaxed">
                    {field.notes}
                  </p>
                )}

                {source.url && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-2 inline-flex items-center gap-1.5 py-1 text-bp-ink underline decoration-bp-gold underline-offset-4 hover:text-white break-all rounded-sm ${FOCUS_RING}`}
                  >
                    <span>Open original source</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>
            ) : (
              <p className="text-xs text-bp-muted">
                Source metadata unavailable{field.sourceId ? ` for ID: ${field.sourceId}` : ''}.
              </p>
            )}
            </Motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
