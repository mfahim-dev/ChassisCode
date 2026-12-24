import SourceBadge from './SourceBadge.jsx';

export default function SpecRow({ label, field, sources = {} }) {
  const hasValue = field && field.value !== null && field.value !== undefined;
  const source = hasValue && field.sourceId ? sources[field.sourceId] : null;

  const formattedValue = hasValue
    ? typeof field.value === 'number'
      ? `${field.value.toLocaleString('en-US')}${field.unit ? ` ${field.unit}` : ''}`
      : `${field.value}${field.unit ? ` ${field.unit}` : ''}`
    : 'Not verified';

  return (
    <div className="py-3.5 border-b border-[#3D6A99] last:border-b-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="min-w-0">
        <dt className="text-sm text-[#B7CCE3]">{label}</dt>
        {hasValue && field.market && (
          <span className="inline-block mt-0.5 text-[11px] font-mono-telemetry text-[#B7CCE3]">
            {field.market} spec
          </span>
        )}
      </div>

      <dd className="flex flex-wrap items-center sm:justify-end gap-3">
        <span
          className={`font-mono-telemetry text-sm sm:text-base ${
            hasValue ? 'text-[#F4F8FC] font-medium' : 'text-[#B7CCE3] italic'
          }`}
        >
          {formattedValue}
        </span>

        {hasValue ? (
          <SourceBadge field={field} source={source} fieldLabel={label} />
        ) : (
          <span className="px-2 py-0.5 rounded-sm border border-[#3D6A99] bg-[#0B2F55] text-[11px] font-mono-telemetry text-[#B7CCE3]">
            Unverified
          </span>
        )}
      </dd>
    </div>
  );
}
