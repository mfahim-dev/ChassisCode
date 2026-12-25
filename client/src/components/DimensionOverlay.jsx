import { useId, useMemo, useState } from 'react';
import { Ruler } from 'lucide-react';
import { buildDimensionOverlayLayout } from '../utils/dimensionOverlay.js';

const MM_PER_INCH = 25.4;

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const PALETTES = [
  {
    slot: 'A',
    stroke: '#FFD23F',
    fill: 'rgba(255, 210, 63, 0.10)',
    dash: undefined,
    badgeBorder: 'border-bp-gold/60',
    badgeText: 'text-bp-gold',
    swatch: 'bg-bp-gold',
  },
  {
    slot: 'B',
    stroke: '#7EE2B8',
    fill: 'rgba(126, 226, 184, 0.10)',
    dash: '6 4',
    badgeBorder: 'border-bp-mint/60',
    badgeText: 'text-bp-mint',
    swatch: 'bg-bp-mint',
  },
];

function formatLength(valueMm, unit = 'mm') {
  if (valueMm === null || valueMm === undefined) return 'Not verified';
  if (unit === 'in') {
    const inches = valueMm / MM_PER_INCH;
    return `${inches.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} in`;
  }
  return `${Math.round(valueMm).toLocaleString('en-US')} mm`;
}

function formatCompact(valueMm, unit = 'mm') {
  if (valueMm === null || valueMm === undefined) return '';
  if (unit === 'in') {
    const inches = valueMm / MM_PER_INCH;
    return `${inches.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} in`;
  }
  return Math.round(valueMm).toLocaleString('en-US');
}

function formatDelta(delta, unit = 'mm') {
  if (!delta) return '—';
  const sign = delta.diffMm > 0 ? '+' : '';
  const pctStr = delta.pct !== null ? ` (${sign}${delta.pct}%)` : '';
  if (unit === 'in') {
    const diffIn = delta.diffMm / MM_PER_INCH;
    const absIn = Math.abs(diffIn).toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    const inSign = diffIn > 0 ? '+' : diffIn < 0 ? '-' : '';
    return `${inSign}${absIn} in${pctStr}`;
  }
  return `${sign}${delta.diffMm.toLocaleString('en-US')} mm${pctStr}`;
}

export default function DimensionOverlay({ cars = [], title = 'Verified Dimension Envelope' }) {
  const [viewMode, setViewMode] = useState('side');
  const [unit, setUnit] = useState('mm');
  const patternPrefix = useId();
  const minorGridId = `${patternPrefix}-minor`;
  const majorGridId = `${patternPrefix}-major`;

  const layout = useMemo(
    () => buildDimensionOverlayLayout(cars, viewMode),
    [cars, viewMode]
  );

  const isCompare = layout.items.length === 2;
  const { canvas, groundY, centerX, centerY, shapes, items, deltas, hasAnyDrawable } = layout;

  const showLegend = isCompare || shapes.some((s) => !s.drawable);

  // Draw larger envelope first so the smaller one sits crisply on top
  const orderedDrawableShapes = [...shapes]
    .filter((s) => s.drawable)
    .sort((a, b) => b.width * b.height - a.width * a.height);

  // Anchor both Length callout lanes below the lowest envelope edge so A & B never collide
  const maxBottomY =
    viewMode === 'side'
      ? groundY
      : orderedDrawableShapes.reduce((max, s) => Math.max(max, s.y + s.height), centerY);

  const metrics = [
    { key: 'lengthMm', label: 'Length' },
    { key: 'widthMm', label: 'Width' },
    { key: 'heightMm', label: 'Height' },
    { key: 'wheelbaseMm', label: 'Wheelbase' },
  ];

  const unitLabel = unit === 'in' ? 'inches (converted from sourced mm)' : 'millimetres';

  return (
    <section
      aria-label={title}
      className="bg-bp-panel border border-bp-line rounded-sm p-4 sm:p-5 space-y-4"
    >
      {/* Header + View & Unit Switchers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold inline-flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sourced Millimeter Scale</span>
          </p>
          <h2 className="text-xl font-bold uppercase text-bp-ink mt-0.5">{title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Dimension projection view"
            className="inline-flex rounded-sm border border-bp-line-control bg-bp-ground p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'side'}
              onClick={() => setViewMode('side')}
              className={`min-h-[44px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
                viewMode === 'side'
                  ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                  : 'text-bp-muted hover:text-bp-ink border border-transparent'
              }`}
            >
              Side (L × H)
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'top'}
              onClick={() => setViewMode('top')}
              className={`min-h-[44px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
                viewMode === 'top'
                  ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                  : 'text-bp-muted hover:text-bp-ink border border-transparent'
              }`}
            >
              Top Plan (L × W)
            </button>
          </div>

          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex rounded-sm border border-bp-line-control bg-bp-ground p-0.5"
          >
            <button
              type="button"
              aria-pressed={unit === 'mm'}
              onClick={() => setUnit('mm')}
              className={`min-h-[44px] px-2.5 rounded-sm text-xs font-mono-telemetry uppercase cursor-pointer transition-colors ${FOCUS_RING} ${
                unit === 'mm'
                  ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                  : 'text-bp-muted hover:text-bp-ink border border-transparent'
              }`}
            >
              mm
            </button>
            <button
              type="button"
              aria-pressed={unit === 'in'}
              onClick={() => setUnit('in')}
              className={`min-h-[44px] px-2.5 rounded-sm text-xs font-mono-telemetry uppercase cursor-pointer transition-colors ${FOCUS_RING} ${
                unit === 'in'
                  ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                  : 'text-bp-muted hover:text-bp-ink border border-transparent'
              }`}
            >
              in
            </button>
          </div>
        </div>
      </div>

      {/* Legend (shown in Compare mode or when a single vehicle is missing verified dims) */}
      {showLegend && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-telemetry">
          {shapes.map((shape) => {
            const palette = PALETTES[shape.index] || PALETTES[0];
            return (
              <div
                key={shape.item.slug || shape.index}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-bp-ground border ${
                  shape.drawable ? palette.badgeBorder : 'border-bp-line'
                }`}
              >
                <span
                  className={`w-3 h-0.5 ${palette.swatch}`}
                  style={
                    palette.dash
                      ? { background: 'none', borderTop: `2px dashed ${palette.stroke}` }
                      : undefined
                  }
                  aria-hidden="true"
                />
                <span className="text-bp-ink">
                  {isCompare ? `${palette.slot} · ` : ''}
                  {shape.item.label}
                  {shape.item.code ? ` (${shape.item.code})` : ''}
                </span>
                {!shape.drawable && (
                  <span className="text-bp-muted">
                    · {viewMode === 'side' ? 'L/H' : 'L/W'} not verified
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Blueprint CAD Viewport */}
      {hasAnyDrawable ? (
        <div className="bg-bp-ground border border-bp-line rounded-sm p-2 sm:p-3 overflow-hidden">
          <svg
            viewBox={`0 0 ${canvas.width} ${canvas.height}`}
            role="img"
            aria-label={
              viewMode === 'side'
                ? `Proportional side dimension envelope showing verified length, height, and wheelbase in ${unitLabel}`
                : `Proportional top plan dimension envelope showing verified length, width, and wheelbase in ${unitLabel}`
            }
            className="w-full h-auto block"
          >
            <defs>
              <pattern id={minorGridId} width="20" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#3D6A99"
                  strokeOpacity="0.18"
                  strokeWidth="0.75"
                />
              </pattern>
              <pattern id={majorGridId} width="100" height="100" patternUnits="userSpaceOnUse">
                <rect width="100" height="100" fill={`url(#${minorGridId})`} />
                <path
                  d="M 100 0 L 0 0 0 100"
                  fill="none"
                  stroke="#3D6A99"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Technical grid */}
            <rect x="0" y="0" width={canvas.width} height={canvas.height} fill={`url(#${majorGridId})`} />

            {/* Datum lines */}
            {viewMode === 'side' ? (
              <>
                <line
                  x1="28"
                  y1={groundY}
                  x2={canvas.width - 28}
                  y2={groundY}
                  stroke="#3D6A99"
                  strokeWidth="1.5"
                />
                <text
                  x="32"
                  y="22"
                  fill="#B7CCE3"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  SIDE ELEVATION · GROUND DATUM (0 {unit})
                </text>
              </>
            ) : (
              <>
                <line
                  x1="28"
                  y1={centerY}
                  x2={canvas.width - 28}
                  y2={centerY}
                  stroke="#3D6A99"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1={centerX}
                  y1="24"
                  x2={centerX}
                  y2={canvas.height - 24}
                  stroke="#3D6A99"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x="32"
                  y="22"
                  fill="#B7CCE3"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  CENTERLINE PLAN PROJECTION
                </text>
              </>
            )}

            {/* Proportional Envelopes */}
            {orderedDrawableShapes.map((shape) => {
              const palette = PALETTES[shape.index] || PALETTES[0];
              const lengthDimY = maxBottomY + (shape.index === 0 ? 22 : 44);
              const crossDimX =
                shape.index === 0 ? shape.x - 16 : shape.x + shape.width + 16;
              const crossTextAnchor = shape.index === 0 ? 'end' : 'start';
              const crossTextX = shape.index === 0 ? crossDimX - 6 : crossDimX + 6;
              const crossValue =
                viewMode === 'side' ? shape.item.heightMm : shape.item.widthMm;
              const sideWbLineY = groundY - (shape.index === 0 ? 12 : 26);
              const sideWbTextY = sideWbLineY - 4;
              const topWbLineY =
                isCompare
                  ? centerY + (shape.index === 0 ? -12 : 16)
                  : centerY - 10;
              const topWbTextY = topWbLineY - 4;

              return (
                <g key={shape.item.slug || shape.index}>
                  {/* Outer verified bounding box */}
                  <rect
                    x={shape.x}
                    y={shape.y}
                    width={shape.width}
                    height={shape.height}
                    fill={palette.fill}
                    stroke={palette.stroke}
                    strokeWidth="2"
                    strokeDasharray={palette.dash}
                  />

                  {/* Corner registration ticks */}
                  <path
                    d={`M ${shape.x} ${shape.y + 8} V ${shape.y} H ${shape.x + 8} M ${shape.x + shape.width - 8} ${shape.y} H ${shape.x + shape.width} V ${shape.y + 8}`}
                    fill="none"
                    stroke={palette.stroke}
                    strokeWidth="2.5"
                  />

                  {/* Wheelbase axle markers (if verified) */}
                  {shape.wheelbase && (
                    <g>
                      {viewMode === 'side' ? (
                        <>
                          <circle
                            cx={shape.wheelbase.x1}
                            cy={groundY}
                            r="5"
                            fill="#0B2F55"
                            stroke={palette.stroke}
                            strokeWidth="2"
                          />
                          <circle
                            cx={shape.wheelbase.x2}
                            cy={groundY}
                            r="5"
                            fill="#0B2F55"
                            stroke={palette.stroke}
                            strokeWidth="2"
                          />
                          <line
                            x1={shape.wheelbase.x1}
                            y1={sideWbLineY}
                            x2={shape.wheelbase.x2}
                            y2={sideWbLineY}
                            stroke={palette.stroke}
                            strokeWidth="1"
                            strokeOpacity="0.85"
                          />
                          <text
                            x={centerX}
                            y={sideWbTextY}
                            textAnchor="middle"
                            fill={palette.stroke}
                            fontSize="11"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {isCompare ? `${palette.slot} ` : ''}WB {formatLength(shape.wheelbase.mm, unit)}
                          </text>
                        </>
                      ) : (
                        <>
                          <line
                            x1={shape.wheelbase.x1}
                            y1={shape.y}
                            x2={shape.wheelbase.x1}
                            y2={shape.y + shape.height}
                            stroke={palette.stroke}
                            strokeWidth="1"
                            strokeOpacity="0.55"
                            strokeDasharray="3 3"
                          />
                          <line
                            x1={shape.wheelbase.x2}
                            y1={shape.y}
                            x2={shape.wheelbase.x2}
                            y2={shape.y + shape.height}
                            stroke={palette.stroke}
                            strokeWidth="1"
                            strokeOpacity="0.55"
                            strokeDasharray="3 3"
                          />
                          <line
                            x1={shape.wheelbase.x1}
                            y1={topWbLineY}
                            x2={shape.wheelbase.x2}
                            y2={topWbLineY}
                            stroke={palette.stroke}
                            strokeWidth="1"
                            strokeOpacity="0.75"
                          />
                          <text
                            x={centerX}
                            y={topWbTextY}
                            textAnchor="middle"
                            fill={palette.stroke}
                            fontSize="11"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {isCompare ? `${palette.slot} ` : ''}WB {formatLength(shape.wheelbase.mm, unit)}
                          </text>
                        </>
                      )}
                    </g>
                  )}

                  {/* Length callout line */}
                  <line
                    x1={shape.x}
                    y1={lengthDimY}
                    x2={shape.x + shape.width}
                    y2={lengthDimY}
                    stroke={palette.stroke}
                    strokeWidth="1"
                  />
                  <line
                    x1={shape.x}
                    y1={lengthDimY - 4}
                    x2={shape.x}
                    y2={lengthDimY + 4}
                    stroke={palette.stroke}
                    strokeWidth="1.2"
                  />
                  <line
                    x1={shape.x + shape.width}
                    y1={lengthDimY - 4}
                    x2={shape.x + shape.width}
                    y2={lengthDimY + 4}
                    stroke={palette.stroke}
                    strokeWidth="1.2"
                  />
                  <text
                    x={centerX}
                    y={lengthDimY - 4}
                    textAnchor="middle"
                    fill={palette.stroke}
                    fontSize="11.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {isCompare ? `${palette.slot}: ` : 'L = '}
                    {formatLength(shape.item.lengthMm, unit)}
                  </text>

                  {/* Height or Width callout line */}
                  <line
                    x1={crossDimX}
                    y1={shape.y}
                    x2={crossDimX}
                    y2={shape.y + shape.height}
                    stroke={palette.stroke}
                    strokeWidth="1"
                  />
                  <line
                    x1={crossDimX - 4}
                    y1={shape.y}
                    x2={crossDimX + 4}
                    y2={shape.y}
                    stroke={palette.stroke}
                    strokeWidth="1.2"
                  />
                  <line
                    x1={crossDimX - 4}
                    y1={shape.y + shape.height}
                    x2={crossDimX + 4}
                    y2={shape.y + shape.height}
                    stroke={palette.stroke}
                    strokeWidth="1.2"
                  />
                  <text
                    x={crossTextX}
                    y={viewMode === 'top' ? shape.y + shape.height / 2 - 7 : shape.y + shape.height / 2 + 4}
                    textAnchor={crossTextAnchor}
                    fill={palette.stroke}
                    fontSize="11.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {viewMode === 'side' ? 'H' : 'W'} {formatCompact(crossValue, unit)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="bg-bp-ground border border-bp-line rounded-sm p-6 text-center space-y-1.5">
          <p className="text-sm font-mono-telemetry uppercase text-bp-ink">
            Dimensions not verified for this projection
          </p>
          <p className="text-xs text-bp-muted max-w-lg mx-auto">
            {viewMode === 'side'
              ? 'Verified millimeter Length and Height measurements are required before drawing a proportional side envelope.'
              : 'Verified millimeter Length and Width measurements are required before drawing a proportional top plan.'}
          </p>
        </div>
      )}

      {/* Compact Numeric Readout Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {metrics.map((metric) => {
          const valA = items[0]?.[metric.key] ?? null;
          const valB = items[1]?.[metric.key] ?? null;
          const delta = deltas?.[metric.key] ?? null;

          return (
            <div
              key={metric.key}
              className="p-2.5 rounded-sm bg-bp-ground border border-bp-line space-y-1"
            >
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-muted">
                {metric.label}
              </p>
              {isCompare ? (
                <div className="space-y-0.5 text-xs font-mono-telemetry">
                  <p className="text-bp-gold">A: {formatLength(valA, unit)}</p>
                  <p className="text-bp-mint">B: {formatLength(valB, unit)}</p>
                  <p className="text-xs text-bp-muted pt-0.5 border-t border-bp-line/60">
                    Δ {formatDelta(delta, unit)}
                  </p>
                </div>
              ) : (
                <p className="text-sm font-mono-telemetry font-semibold text-bp-ink">
                  {formatLength(valA, unit)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Honest provenance disclaimer */}
      <p className="text-xs text-bp-muted">
        Proportional bounding envelope derived strictly from verified millimeter specs — not an illustrated vehicle body
        silhouette.
      </p>
    </section>
  );
}
