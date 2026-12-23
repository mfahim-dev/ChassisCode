import { Car, Source } from '../models/index.js';
import { AppError } from '../utils/errors.js';

const NUMERIC_SPEC_KEYS = [
  'power',
  'torque',
  'weightKg',
  'zeroTo100Sec',
  'topSpeedKmh',
  'wheelbaseMm',
  'lengthMm',
  'widthMm',
  'heightMm',
  'batteryKwh',
];

function collectSourceIds(doc) {
  const ids = new Set();
  if (!doc) return ids;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;

  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.sourceId === 'string' && node.sourceId.trim()) {
      ids.add(node.sourceId.trim());
    }
    if (Array.isArray(node.sourceIds)) {
      for (const s of node.sourceIds) {
        if (typeof s === 'string' && s.trim()) ids.add(s.trim());
      }
    }
    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') visit(val);
    }
  };

  visit(plain);
  return ids;
}

async function resolveSourcesMap(sourceIdSet) {
  if (!sourceIdSet.size) return {};
  const docs = await Source.find({ sourceId: { $in: Array.from(sourceIdSet) } });
  const map = {};
  for (const doc of docs) {
    map[doc.sourceId] = doc;
  }
  return map;
}

function computeNumericDiff(leftField, rightField) {
  const leftVal = leftField?.value;
  const rightVal = rightField?.value;

  if (
    typeof leftVal !== 'number' ||
    !Number.isFinite(leftVal) ||
    typeof rightVal !== 'number' ||
    !Number.isFinite(rightVal)
  ) {
    return {
      status: 'missing',
      delta: null,
      percentDiff: null,
      unit: null,
    };
  }

  const leftUnit = String(leftField?.unit || '').trim();
  const rightUnit = String(rightField?.unit || '').trim();

  if (leftUnit.toLowerCase() !== rightUnit.toLowerCase()) {
    return {
      status: 'unit_mismatch',
      delta: null,
      percentDiff: null,
      unit: null,
      leftUnit,
      rightUnit,
    };
  }

  const delta = Number((rightVal - leftVal).toFixed(2));
  const percentDiff =
    leftVal !== 0 ? Number((((rightVal - leftVal) / leftVal) * 100).toFixed(1)) : null;
  const direction = delta === 0 ? 'equal' : delta > 0 ? 'higher' : 'lower';

  return {
    status: 'comparable',
    delta,
    percentDiff,
    direction,
    unit: leftUnit,
  };
}

export async function compareCars(req, res, next) {
  try {
    const raw = req.validated.query.cars;
    const slugs = raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (slugs.length !== 2) {
      return next(
        new AppError('Provide exactly two vehicle slugs separated by a comma (e.g. ?cars=slugA,slugB)', 400)
      );
    }

    if (slugs[0] === slugs[1]) {
      return next(new AppError('Select two different vehicles to compare', 400));
    }

    const docs = await Car.find({ slug: { $in: slugs } }).populate('engineRef');
    const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));

    const missing = slugs.filter((s) => !bySlug.has(s));
    if (missing.length > 0) {
      return next(new AppError(`Vehicle not found for comparison: ${missing.join(', ')}`, 404));
    }

    const carA = bySlug.get(slugs[0]);
    const carB = bySlug.get(slugs[1]);
    const engineA = carA.engineRef || null;
    const engineB = carB.engineRef || null;

    const sourceIds = new Set([
      ...collectSourceIds(carA),
      ...collectSourceIds(carB),
      ...collectSourceIds(engineA),
      ...collectSourceIds(engineB),
    ]);
    const sources = await resolveSourcesMap(sourceIds);

    const differences = {};
    for (const key of NUMERIC_SPEC_KEYS) {
      differences[key] = computeNumericDiff(carA.specs?.[key], carB.specs?.[key]);
    }

    return res.status(200).json({
      cars: [carA, carB],
      engines: [engineA, engineB],
      differences,
      sources,
    });
  } catch (err) {
    return next(err);
  }
}
