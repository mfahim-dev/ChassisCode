import { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { getCars } from '../api/client.js';

function formatYearRange(years) {
  if (!years?.start) return '';
  if (years.end && years.end === years.start) return String(years.start);
  return `${years.start}–${years.end || 'Present'}`;
}

export default function VehiclePicker({
  label,
  selectedCar = null,
  selectedSlugFallback = '',
  excludedSlug = '',
  onSelect,
  onClear,
  accent = 'default',
  placeholder = 'Search make, model, or chassis code...',
  id,
  error = '',
  describedBy,
}) {
  const generatedId = useId();
  const inputId = id || `picker-${generatedId}`;
  const listboxId = `${inputId}-listbox`;

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const optionRefs = useRef([]);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setActiveIndex(-1);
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
          setActiveIndex(items.length > 0 ? 0 : -1);
        })
        .catch(() => {
          if (active) {
            setResults([]);
            setActiveIndex(-1);
          }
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

  useEffect(() => {
    if (open && activeIndex >= 0 && optionRefs.current[activeIndex]) {
      optionRefs.current[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  function selectItem(item) {
    onSelect?.(item.slug, item);
    setOpen(false);
    setQuery('');
    setActiveIndex(-1);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setQuery('');
        return;
      }
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setQuery('');
        return;
      }
      if (results.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter') {
      if (open && activeIndex >= 0 && results[activeIndex]) {
        e.preventDefault();
        selectItem(results[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const displayValue = open
    ? query
    : selectedCar
      ? `${selectedCar.make} ${selectedCar.model} (${selectedCar.generation})`
      : selectedSlugFallback || query;

  const showClear = (open && Boolean(query)) || (!open && Boolean(onClear) && Boolean(selectedCar || selectedSlugFallback));

  const labelAccentClass =
    accent === 'gold'
      ? 'text-bp-gold'
      : accent === 'mint'
        ? 'text-bp-mint'
        : 'text-bp-muted';

  const activeDescendantId =
    open && activeIndex >= 0 && results[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className={`block text-[11px] font-mono-telemetry uppercase tracking-wider mb-1.5 ${labelAccentClass}`}
      >
        {label}
      </label>

      <div className="relative">
        <Search
          className="w-4 h-4 text-bp-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendantId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          value={displayValue}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full min-h-[44px] pl-9 pr-12 bg-bp-ground border rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground ${
            error ? 'border-[#FF8A80]' : 'border-bp-line-control'
          }`}
        />
        {showClear && (
          <button
            type="button"
            onClick={() => {
              if (open && query) {
                setQuery('');
              } else if (onClear) {
                onClear();
                setQuery('');
                setOpen(false);
              }
            }}
            aria-label={open && query ? `Clear ${label} search` : `Clear selected ${label}`}
            className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-bp-muted hover:text-bp-ink cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-bp-panel-elevated border border-bp-line-control rounded-sm shadow-2xl max-h-72 overflow-y-auto divide-y divide-bp-line"
        >
          {searching && (
            <p className="px-3.5 py-3 text-xs font-mono-telemetry text-bp-muted" role="status">
              Searching catalog...
            </p>
          )}
          {!searching && results.length === 0 && (
            <p className="px-3.5 py-3 text-xs text-bp-muted">No matching vehicles found.</p>
          )}
          {!searching &&
            results.map((item, idx) => {
              const isSelected = selectedCar?.slug === item.slug || selectedSlugFallback === item.slug;
              const isActive = idx === activeIndex;
              return (
                <div
                  key={item.slug}
                  id={`${listboxId}-opt-${idx}`}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectItem(item)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer min-h-[44px] transition-colors ${
                    isActive ? 'bg-bp-panel ring-1 ring-inset ring-bp-gold/60' : 'hover:bg-bp-panel'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-bp-ink truncate">
                      {item.make} {item.model}{' '}
                      <span className="text-bp-muted font-normal">{item.generation}</span>
                    </p>
                    <p className="text-[11px] font-mono-telemetry text-bp-muted truncate">
                      {formatYearRange(item.years)} · {item.bodyType}
                      {item.primaryChassisCode ? ` · ${item.primaryChassisCode}` : ''}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 text-[11px] font-mono-telemetry px-2 py-0.5 rounded-sm border ${
                      item.level === 'verified'
                        ? 'border-bp-mint/50 bg-bp-mint/10 text-bp-mint'
                        : 'border-bp-gold/50 bg-bp-gold/10 text-bp-gold'
                    }`}
                  >
                    {item.level === 'verified' ? 'Verified' : 'Basic'}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
