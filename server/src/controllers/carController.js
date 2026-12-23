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

async function computeFacets() {
  const [result] = await Car.aggregate([
    {
      $facet: {
        makes: [
          { $group: { _id: '$make' } },
          { $sort: { _id: 1 } },
        ],
        bodyTypes: [
          { $group: { _id: '$bodyType' } },
          { $sort: { _id: 1 } },
        ],
        powertrainTypes: [
          { $group: { _id: '$powertrainType' } },
          { $sort: { _id: 1 } },
        ],
        levels: [
          { $group: { _id: '$level', count: { $sum: 1 } } },
        ],
      },
    },
  ]);

  const levelMap = {};
  for (const entry of result?.levels || []) {
    levelMap[entry._id] = entry.count;
  }

  const verified = levelMap.verified || 0;
  const basic = levelMap.basic || 0;

  return {
    makes: (result?.makes || []).map((m) => m._id).filter(Boolean),
    bodyTypes: (result?.bodyTypes || []).map((b) => b._id).filter(Boolean),
    powertrainTypes: (result?.powertrainTypes || []).map((p) => p._id).filter(Boolean),
    counts: {
      total: verified + basic,
      verified,
      basic,
    },
  };
}

export async function listCars(req, res, next) {
  try {
    const { q, level, bodyType, powertrainType, make, page, limit } = req.validated.query;
    const match = {};

    if (level) match.level = level;
    if (bodyType) match.bodyType = new RegExp(`^${escapeRegex(bodyType)}$`, 'i');
    if (powertrainType) match.powertrainType = powertrainType;
    if (make) match.make = new RegExp(`^${escapeRegex(make)}$`, 'i');

    const trimmedQ = q ? q.trim() : '';
    const lowerQ = trimmedQ.toLowerCase();
    const escapedQ = trimmedQ ? escapeRegex(trimmedQ) : '';
    const normalizedQuery = trimmedQ ? normalizeCode(trimmedQ) : '';

    if (trimmedQ) {
      const tokens = trimmedQ.split(/\s+/).filter(Boolean).slice(0, 5);
      const tokenClauses = tokens.map((token) => {
        const tokenRegex = new RegExp(escapeRegex(token), 'i');
        const tokenCode = normalizeCode(token);
        const tokenCodePrefix = tokenCode ? new RegExp(`^${escapeRegex(tokenCode)}`, 'i') : null;
        return {
          $or: [
            { make: tokenRegex },
            { model: tokenRegex },
            { generation: tokenRegex },
            { variant: tokenRegex },
            { primaryChassisCode: tokenRegex },
            ...(tokenCodePrefix ? [{ normalizedCodes: tokenCodePrefix }] : []),
          ],
        };
      });

      if (tokenClauses.length === 1) {
        match.$or = tokenClauses[0].$or;
      } else if (tokenClauses.length > 1) {
        match.$and = tokenClauses;
      }
    }

    const skip = (page - 1) * limit;
    const pipeline = [];

    if (Object.keys(match).length > 0) {
      pipeline.push({ $match: match });
    }

    const addFields = {
      _levelRank: { $cond: [{ $eq: ['$level', 'verified'] }, 1, 0] },
    };

    if (trimmedQ) {
      const branches = [];

      if (normalizedQuery) {
        branches.push({
          case: { $in: [normalizedQuery, { $ifNull: ['$normalizedCodes', []] }] },
          then: 5,
        });
        branches.push({
          case: {
            $anyElementTrue: {
              $map: {
                input: { $ifNull: ['$normalizedCodes', []] },
                as: 'code',
                in: {
                  $regexMatch: {
                    input: '$$code',
                    regex: `^${escapeRegex(normalizedQuery)}`,
                    options: 'i',
                  },
                },
              },
            },
          },
          then: 4,
        });
      }

      branches.push({
        case: {
          $or: [
            { $eq: [{ $toLower: '$make' }, lowerQ] },
            { $eq: [{ $toLower: '$model' }, lowerQ] },
            { $eq: [{ $toLower: { $concat: ['$make', ' ', '$model'] } }, lowerQ] },
          ],
        },
        then: 3,
      });

      branches.push({
        case: {
          $or: [
            { $regexMatch: { input: '$make', regex: `^${escapedQ}`, options: 'i' } },
            { $regexMatch: { input: '$model', regex: `^${escapedQ}`, options: 'i' } },
            {
              $regexMatch: {
                input: { $concat: ['$make', ' ', '$model'] },
                regex: `^${escapedQ}`,
                options: 'i',
              },
            },
          ],
        },
        then: 2,
      });

      addFields._searchRank = {
        $switch: {
          branches,
          default: 1,
        },
      };
    }

    pipeline.push({ $addFields: addFields });

    pipeline.push({
      $sort: trimmedQ
        ? { _searchRank: -1, _levelRank: -1, make: 1, model: 1, generation: 1 }
        : { _levelRank: -1, make: 1, model: 1, generation: 1 },
    });

    pipeline.push({
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'engines',
              localField: 'engineRef',
              foreignField: '_id',
              as: '_engineLookup',
            },
          },
          {
            $addFields: {
              engineRef: {
                $let: {
                  vars: { eng: { $arrayElemAt: ['$_engineLookup', 0] } },
                  in: {
                    $cond: [
                      { $ifNull: ['$$eng', false] },
                      {
                        _id: '$$eng._id',
                        code: '$$eng.code',
                        normalizedCode: '$$eng.normalizedCode',
                        maker: '$$eng.maker',
                        configuration: '$$eng.configuration',
                      },
                      null,
                    ],
                  },
                },
              },
            },
          },
          {
            $project: {
              _searchRank: 0,
              _levelRank: 0,
              _engineLookup: 0,
            },
          },
        ],
        totalCount: [{ $count: 'count' }],
      },
    });

    const [[aggResult], facets] = await Promise.all([Car.aggregate(pipeline), computeFacets()]);

    const items = aggResult?.items || [];
    const total = aggResult?.totalCount?.[0]?.count || 0;

    return res.status(200).json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      facets,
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
