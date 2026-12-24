/**
 * Pure geometry helpers for ChassisCode's Verified Dimension Overlay.
 *
 * Computes proportional SVG bounding envelopes strictly from sourced millimeter
 * specifications (lengthMm, widthMm, heightMm, wheelbaseMm). Missing values
 * remain null and are never estimated or fabricated.
 */

const CANVAS = {
  width: 760,
  height: 320,
  padLeft: 76,
  padRight: 76,
  padTop: 48,
  padBottom: 68,
};

function readPositiveMm(field) {
  if (!field || field.value === null || field.value === undefined) return null;
  const num = Number(field.value);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (field.unit && String(field.unit).trim().toLowerCase() !== 'mm') return null;
  return num;
}

export function extractCarDimensions(car) {
  const specs = car?.specs || {};
  const lengthMm = readPositiveMm(specs.lengthMm);
  const widthMm = readPositiveMm(specs.widthMm);
  const heightMm = readPositiveMm(specs.heightMm);
  const wheelbaseMm = readPositiveMm(specs.wheelbaseMm);

  const missing = [];
  if (lengthMm === null) missing.push('Length');
  if (widthMm === null) missing.push('Width');
  if (heightMm === null) missing.push('Height');
  if (wheelbaseMm === null) missing.push('Wheelbase');

  return {
    slug: car?.slug || '',
    label: car ? `${car.make} ${car.model}` : 'Vehicle',
    code: car?.primaryChassisCode || car?.generation || '',
    lengthMm,
    widthMm,
    heightMm,
    wheelbaseMm,
    hasSide: lengthMm !== null && heightMm !== null,
    hasTop: lengthMm !== null && widthMm !== null,
    hasAny: lengthMm !== null || widthMm !== null || heightMm !== null || wheelbaseMm !== null,
    missing,
  };
}

export function computeDimensionDelta(aMm, bMm) {
  if (aMm === null || bMm === null) return null;
  const diffMm = Math.round(bMm - aMm);
  const pct = aMm > 0 ? Number(((diffMm / aMm) * 100).toFixed(1)) : null;
  return { diffMm, pct };
}

/**
 * Builds shared-scale SVG layout geometry for 1 or 2 vehicles.
 *
 * @param {Array<object>} cars - 1 or 2 car documents
 * @param {'side' | 'top'} viewMode - 'side' (Length x Height) or 'top' (Length x Width)
 */
export function buildDimensionOverlayLayout(cars, viewMode = 'side') {
  const normalizedView = viewMode === 'top' ? 'top' : 'side';
  const items = (cars || []).filter(Boolean).slice(0, 2).map(extractCarDimensions);

  const validItems = items.filter((item) =>
    normalizedView === 'side' ? item.hasSide : item.hasTop
  );

  const plotWidth = CANVAS.width - CANVAS.padLeft - CANVAS.padRight;
  const plotHeight = CANVAS.height - CANVAS.padTop - CANVAS.padBottom;
  const centerX = CANVAS.padLeft + plotWidth / 2;
  const centerY = CANVAS.padTop + plotHeight / 2;
  const groundY = CANVAS.height - CANVAS.padBottom;

  let maxLengthMm = 0;
  let maxCrossMm = 0;

  for (const item of validItems) {
    if (item.lengthMm > maxLengthMm) maxLengthMm = item.lengthMm;
    const cross = normalizedView === 'side' ? item.heightMm : item.widthMm;
    if (cross > maxCrossMm) maxCrossMm = cross;
  }

  const pxPerMm =
    maxLengthMm > 0 && maxCrossMm > 0
      ? Math.min(plotWidth / maxLengthMm, plotHeight / maxCrossMm)
      : 0;

  const shapes = items.map((item, index) => {
    const canDraw = normalizedView === 'side' ? item.hasSide : item.hasTop;
    if (!canDraw || pxPerMm <= 0) {
      return {
        index,
        item,
        drawable: false,
      };
    }

    const crossMm = normalizedView === 'side' ? item.heightMm : item.widthMm;
    const rectW = Number((item.lengthMm * pxPerMm).toFixed(2));
    const rectH = Number((crossMm * pxPerMm).toFixed(2));
    const x = Number((centerX - rectW / 2).toFixed(2));
    const y =
      normalizedView === 'side'
        ? Number((groundY - rectH).toFixed(2))
        : Number((centerY - rectH / 2).toFixed(2));

    let wheelbase = null;
    if (item.wheelbaseMm !== null && item.wheelbaseMm <= item.lengthMm) {
      const wbW = Number((item.wheelbaseMm * pxPerMm).toFixed(2));
      wheelbase = {
        mm: item.wheelbaseMm,
        widthPx: wbW,
        x1: Number((centerX - wbW / 2).toFixed(2)),
        x2: Number((centerX + wbW / 2).toFixed(2)),
      };
    }

    return {
      index,
      item,
      drawable: true,
      x,
      y,
      width: rectW,
      height: rectH,
      wheelbase,
    };
  });

  const deltas =
    items.length === 2
      ? {
          lengthMm: computeDimensionDelta(items[0].lengthMm, items[1].lengthMm),
          widthMm: computeDimensionDelta(items[0].widthMm, items[1].widthMm),
          heightMm: computeDimensionDelta(items[0].heightMm, items[1].heightMm),
          wheelbaseMm: computeDimensionDelta(items[0].wheelbaseMm, items[1].wheelbaseMm),
        }
      : null;

  return {
    viewMode: normalizedView,
    canvas: CANVAS,
    centerX,
    centerY,
    groundY,
    pxPerMm,
    hasAnyDrawable: validItems.length > 0,
    shapes,
    items,
    deltas,
  };
}
