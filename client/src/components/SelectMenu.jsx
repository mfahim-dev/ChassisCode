import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Custom Midnight Carbon dropdown menu replacing browser-default <select>.
 * Implements WAI-ARIA listbox semantics with full keyboard navigation.
 */
export default function SelectMenu({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  ariaLabel,
  className = '',
  buttonClassName = '',
  menuAlign = 'left',
  disabled = false,
}) {
  const generatedId = useId();
  const triggerId = id || `select-trigger-${generatedId}`;
  const listboxId = `select-listbox-${generatedId}`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string'
          ? { value: opt, label: opt }
          : { value: opt.value ?? '', label: opt.label ?? String(opt.value ?? ''), sublabel: opt.sublabel }
      ),
    [options]
  );

  const selectedIndex = useMemo(
    () => normalizedOptions.findIndex((opt) => String(opt.value) === String(value)),
    [normalizedOptions, value]
  );

  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (open && activeIndex >= 0 && optionRefs.current[activeIndex]) {
      optionRefs.current[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  function openMenu(initialIndex) {
    if (disabled || normalizedOptions.length === 0) return;
    const target =
      typeof initialIndex === 'number'
        ? initialIndex
        : selectedIndex >= 0
          ? selectedIndex
          : 0;
    setActiveIndex(target);
    setOpen(true);
  }

  function closeMenu(returnFocus = false) {
    setOpen(false);
    setActiveIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }

  function selectOption(opt) {
    onChange(opt.value);
    closeMenu(true);
  }

  function handleKeyDown(e) {
    if (disabled) return;

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu(selectedIndex >= 0 ? selectedIndex : 0);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key === 'Tab') {
      closeMenu(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % normalizedOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? normalizedOptions.length - 1 : prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(normalizedOptions.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = normalizedOptions[activeIndex];
      if (target) selectOption(target);
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] px-3.5 py-2 inline-flex items-center justify-between gap-2.5 rounded-md bg-bp-ground border text-sm text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:border-bp-gold focus-visible:shadow-[0_0_0_3px_rgba(255,59,48,0.18)] ${
          open
            ? 'border-bp-gold shadow-[0_0_0_3px_rgba(255,59,48,0.18)] text-bp-ink'
            : 'border-bp-line-control hover:border-bp-muted text-bp-ink'
        } ${buttonClassName}`}
      >
        <span className={`truncate ${selectedOption ? 'text-bp-ink' : 'text-bp-muted'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-bp-gold' : 'text-bp-muted'
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={triggerId}
          className={`absolute z-50 mt-1.5 min-w-full w-max max-w-[min(22rem,90vw)] max-h-72 overflow-y-auto rounded-md bg-bp-panel border border-bp-line-control shadow-2xl shadow-black/80 py-1.5 backdrop-blur-md ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {normalizedOptions.map((opt, idx) => {
            const isSelected = idx === selectedIndex;
            const isActive = idx === activeIndex;
            return (
              <li
                key={`${opt.value}-${idx}`}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(opt);
                }}
                className={`min-h-[40px] px-3.5 py-2 flex items-center justify-between gap-3 text-sm cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-bp-gold/14 text-bp-ink font-medium'
                    : isActive
                      ? 'bg-bp-panel-elevated text-bp-ink'
                      : 'text-bp-muted hover:bg-bp-panel-elevated hover:text-bp-ink'
                }`}
              >
                <div className="min-w-0">
                  <span className="block truncate">{opt.label}</span>
                  {opt.sublabel && (
                    <span className="block text-[11px] font-mono-telemetry text-bp-muted truncate">
                      {opt.sublabel}
                    </span>
                  )}
                </div>
                {isSelected && (
                  <Check className="w-4 h-4 shrink-0 text-bp-gold" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
