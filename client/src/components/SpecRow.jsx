import SourceBadge from './SourceBadge.jsx';

export default function SpecRow({ label, field, sources = {} }) {
  const hasValue = field && field.value !== null && field.value !== undefined;
  const source = hasValue && field.sourceId ? sources[field.sourceId] : null;
  const hasMarket = hasValue && Boolean(field.market);
  const hasNotes = hasValue && Boolean(field.notes);

  const formattedValue = hasValue
    ? typeof field.value === 'number'
      ? `${field.value.toLocaleString('en-US')}${field.unit ? ` ${field.unit}` : ''}`
      : `${field.value}${field.unit ? ` ${field.unit}` : ''}`
    : 'Not verified';

  return (
    <div className="py-3.5 border-b border-bp-line last:border-b-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="min-w-0">
        <dt className="text-sm text-bp-muted">{label}</dt>
        {(hasMarket || hasNotes) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-mono-telemetry text-bp-muted">
            {hasMarket && <span>{field.market} spec</span>}
            {hasMarket && hasNotes && <span aria-hidden="true">·</span>}
            {hasNotes && (
              <span className="inline-flex items-center gap-1 text-bp-gold">
                <span className="w-1.5 h-1.5 rounded-full bg-bp-gold" aria-hidden="true" />
                <span>Note</span>
              </span>
            )}
          </div>
        )}
      </div>

      <dd className="flex flex-wrap items-center sm:justify-end gap-3">
        <span
          className={`font-mono-telemetry text-sm sm:text-base ${
            hasValue ? 'text-bp-ink font-medium' : 'text-bp-muted italic'
          }`}
        >
          {formattedValue}
        </span>

        {hasValue && <SourceBadge field={field} source={source} fieldLabel={label} />}
      </dd>
    </div>
  );
}
