import { Car, Correction } from '../models/index.js';
import { AppError } from '../utils/errors.js';

export async function listCorrections(req, res, next) {
  try {
    const limit = req.validated?.query?.limit ?? 20;
    const items = await Correction.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('carSlug field proposedValue sourceUrl sourceTitle notes status createdAt')
      .lean();

    const [pendingCount, acceptedCount] = await Promise.all([
      Correction.countDocuments({ status: 'pending' }),
      Correction.countDocuments({ status: 'accepted' }),
    ]);

    res.status(200).json({
      items,
      counts: {
        pending: pendingCount,
        accepted: acceptedCount,
        total: items.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createCorrection(req, res, next) {
  try {
    const { carSlug, field, proposedValue, sourceUrl, sourceTitle, notes } = req.validated.body;

    let carRef = null;
    let resolvedSlug = '';

    if (carSlug) {
      const car = await Car.findOne({ slug: carSlug.toLowerCase() }).select('_id slug').lean();
      if (!car) {
        throw new AppError(`Vehicle "${carSlug}" not found in archive`, 404);
      }
      carRef = car._id;
      resolvedSlug = car.slug;
    }

    const doc = await Correction.create({
      carRef,
      carSlug: resolvedSlug,
      field,
      proposedValue,
      sourceUrl,
      sourceTitle: sourceTitle || '',
      notes: notes || '',
      status: 'pending',
    });

    res.status(201).json({
      correction: {
        id: doc._id,
        carSlug: doc.carSlug,
        field: doc.field,
        proposedValue: doc.proposedValue,
        sourceUrl: doc.sourceUrl,
        sourceTitle: doc.sourceTitle,
        notes: doc.notes,
        status: doc.status,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}
