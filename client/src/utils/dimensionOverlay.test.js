import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDimensionOverlayLayout,
  computeDimensionDelta,
  extractCarDimensions,
} from './dimensionOverlay.js';

const ALTO = {
  slug: 'suzuki-alto-ha36s',
  make: 'Suzuki',
  model: 'Alto',
  generation: '8th Gen',
  primaryChassisCode: 'HA36S',
  specs: {
    lengthMm: { value: 3395, unit: 'mm' },
    widthMm: { value: 1475, unit: 'mm' },
    heightMm: { value: 1475, unit: 'mm' },
    wheelbaseMm: { value: 2460, unit: 'mm' },
  },
};

const F150 = {
  slug: 'ford-f-150-p702',
  make: 'Ford',
  model: 'F-150',
  generation: '14th Gen',
  primaryChassisCode: 'P702',
  specs: {
    lengthMm: { value: 5885, unit: 'mm' },
    widthMm: { value: 2029, unit: 'mm' },
    heightMm: { value: 1961, unit: 'mm' },
    wheelbaseMm: { value: 3693, unit: 'mm' },
  },
};

const BASIC_CAR = {
  slug: 'honda-civic-basic',
  make: 'Honda',
  model: 'Civic',
  generation: 'Basic',
  specs: {
    lengthMm: { value: null, unit: 'mm' },
    widthMm: { value: null, unit: 'mm' },
    heightMm: { value: null, unit: 'mm' },
    wheelbaseMm: { value: null, unit: 'mm' },
  },
};

test('extractCarDimensions reads valid millimeter specs and flags missing fields', () => {
  const alto = extractCarDimensions(ALTO);
  assert.equal(alto.lengthMm, 3395);
  assert.equal(alto.widthMm, 1475);
  assert.equal(alto.heightMm, 1475);
  assert.equal(alto.wheelbaseMm, 2460);
  assert.equal(alto.hasSide, true);
  assert.equal(alto.hasTop, true);
  assert.deepEqual(alto.missing, []);

  const basic = extractCarDimensions(BASIC_CAR);
  assert.equal(basic.hasSide, false);
  assert.equal(basic.hasTop, false);
  assert.equal(basic.hasAny, false);
  assert.deepEqual(basic.missing, ['Length', 'Width', 'Height', 'Wheelbase']);
});

test('buildDimensionOverlayLayout uses exact shared scale for two vehicles', () => {
  const sideLayout = buildDimensionOverlayLayout([ALTO, F150], 'side');
  assert.equal(sideLayout.hasAnyDrawable, true);
  assert.equal(sideLayout.shapes.length, 2);

  const [altoShape, f150Shape] = sideLayout.shapes;
  assert.equal(altoShape.drawable, true);
  assert.equal(f150Shape.drawable, true);

  // Proportional ratio must match actual millimeter length ratio
  const expectedRatio = 3395 / 5885;
  const actualRatio = altoShape.width / f150Shape.width;
  assert.ok(Math.abs(actualRatio - expectedRatio) < 0.001);

  // Side view aligns both vehicles on the shared ground datum line
  assert.ok(Math.abs(altoShape.y + altoShape.height - sideLayout.groundY) < 0.05);
  assert.ok(Math.abs(f150Shape.y + f150Shape.height - sideLayout.groundY) < 0.05);

  // Exact deltas
  assert.deepEqual(sideLayout.deltas.lengthMm, { diffMm: 2490, pct: 73.3 });
  assert.deepEqual(sideLayout.deltas.heightMm, { diffMm: 486, pct: 32.9 });
});

test('buildDimensionOverlayLayout handles top view and partial missing specs honestly', () => {
  const topLayout = buildDimensionOverlayLayout([ALTO, BASIC_CAR], 'top');
  assert.equal(topLayout.hasAnyDrawable, true);
  assert.equal(topLayout.shapes[0].drawable, true);
  assert.equal(topLayout.shapes[1].drawable, false);
  assert.equal(topLayout.deltas.lengthMm, null);

  const emptyLayout = buildDimensionOverlayLayout([BASIC_CAR], 'side');
  assert.equal(emptyLayout.hasAnyDrawable, false);
  assert.equal(emptyLayout.pxPerMm, 0);
});

test('computeDimensionDelta returns null when either measurement is missing', () => {
  assert.equal(computeDimensionDelta(null, 4500), null);
  assert.equal(computeDimensionDelta(4500, null), null);
  assert.deepEqual(computeDimensionDelta(4000, 4400), { diffMm: 400, pct: 10 });
});
