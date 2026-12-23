import { Engine, Car, Source } from '../models/index.js';
import { AppError, normalizeCode } from '../utils/errors.js';

export async function listEngines(_req, res, next) {
  try {
    const items = await Engine.find({}).sort({ maker: 1, code: 1 });
    return res.status(200).json({ items, total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function getEngineByCode(req, res, next) {
  try {
    const { code } = req.validated.params;
    const normalized = normalizeCode(code);
    if (!normalized) {
      return next(new AppError('Invalid engine code', 400));
    }

    const engine = await Engine.findOne({ normalizedCode: normalized });
    if (!engine) {
      return next(new AppError(`Engine not found: ${code}`, 404));
    }

    const cars = await Car.find({
      $or: [{ engineRef: engine._id }, { engineCode: engine.code }],
    }).select('make model generation variant makeSlug modelSlug generationSlug slug primaryChassisCode years bodyType level photos');

    const sourceIdSet = new Set(engine.sourceIds || []);
    const plain = engine.toObject();
    for (const val of Object.values(plain)) {
      if (val && typeof val === 'object' && typeof val.sourceId === 'string') {
        sourceIdSet.add(val.sourceId);
      }
    }

    const sourceDocs = await Source.find({ sourceId: { $in: Array.from(sourceIdSet) } });
    const sources = {};
    for (const doc of sourceDocs) {
      sources[doc.sourceId] = doc;
    }

    return res.status(200).json({ engine, cars, sources });
  } catch (err) {
    return next(err);
  }
}
