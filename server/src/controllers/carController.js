import { Car, Source } from '../models/index.js';
import { AppError, escapeRegex, normalizeCode } from '../utils/errors.js';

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

export async function listCars(req, res, next) {
  try {
    const { q, level, bodyType, powertrainType, make, page, limit } = req.validated.query;
    const filter = {};

    if (level) filter.level = level;
    if (bodyType) filter.bodyType = new RegExp(`^${escapeRegex(bodyType)}$`, 'i');
    if (powertrainType) filter.powertrainType = powertrainType;
    if (make) filter.make = new RegExp(`^${escapeRegex(make)}$`, 'i');

    const normalizedQuery = q ? normalizeCode(q) : '';
    if (q) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      const codePrefix = normalizedQuery ? new RegExp(`^${escapeRegex(normalizedQuery)}`, 'i') : null;
      filter.$or = [
        { make: regex },
        { model: regex },
        { generation: regex },
        { variant: regex },
        { primaryChassisCode: regex },
        ...(codePrefix ? [{ normalizedCodes: codePrefix }] : []),
      ];
    }

    const skip = (page - 1) * limit;
    const [rawItems, total] = await Promise.all([
      Car.find(filter)
        .sort({ level: -1, make: 1, model: 1 })
        .skip(skip)
        .limit(limit)
        .populate('engineRef', 'code normalizedCode maker configuration'),
      Car.countDocuments(filter),
    ]);

    let items = rawItems;
    if (normalizedQuery) {
      const score = (car) => {
        if (car.normalizedCodes?.includes(normalizedQuery)) return 3;
        if (car.normalizedCodes?.some((c) => c.startsWith(normalizedQuery))) return 2;
        if (car.make.toLowerCase().startsWith(q.trim().toLowerCase()) || car.model.toLowerCase().startsWith(q.trim().toLowerCase())) {
          return 1;
        }
        return 0;
      };
      items = [...rawItems].sort((a, b) => score(b) - score(a));
    }

    return res.status(200).json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCarByPath(req, res, next) {
  try {
    const { make, model, generation } = req.validated.params;
    const car = await Car.findOne({
      makeSlug: make.toLowerCase(),
      modelSlug: model.toLowerCase(),
      generationSlug: generation.toLowerCase(),
    }).populate('engineRef');

    if (!car) {
      return next(new AppError(`Vehicle not found: ${make}/${model}/${generation}`, 404));
    }

    const engine = car.engineRef || null;
    const sourceIds = new Set([...collectSourceIds(car), ...collectSourceIds(engine)]);
    const sources = await resolveSourcesMap(sourceIds);

    return res.status(200).json({
      car,
      engine,
      sources,
    });
  } catch (err) {
    return next(err);
  }
}

export async function resolveChassisCode(req, res, next) {
  try {
    const { code } = req.validated.params;
    const normalized = normalizeCode(code);
    if (!normalized) {
      return next(new AppError('Invalid chassis code', 400));
    }

    const car = await Car.findOne({ normalizedCodes: normalized }).select(
      'make model generation makeSlug modelSlug generationSlug slug primaryChassisCode'
    );

    if (!car) {
      return next(new AppError(`No vehicle found for chassis code: ${code}`, 404));
    }

    return res.status(200).json({
      code,
      normalizedCode: normalized,
      redirectPath: `/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`,
      car,
    });
  } catch (err) {
    return next(err);
  }
}
