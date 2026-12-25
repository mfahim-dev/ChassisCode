import mongoose from 'mongoose';
import { Car, GarageItem, User } from '../models/index.js';
import { AppError } from '../utils/errors.js';

const CAR_SUMMARY_SELECT =
  'slug make model generation variant makeSlug modelSlug generationSlug primaryChassisCode bodyType years level powertrainType engineCode photos';

async function attachCarsToItems(items) {
  if (!items.length) return [];
  const slugs = [...new Set(items.map((item) => item.carSlug))];
  const cars = await Car.find({ slug: { $in: slugs } })
    .select(CAR_SUMMARY_SELECT)
    .lean();
  const carBySlug = new Map(cars.map((car) => [car.slug, car]));

  return items.map((item) => {
    const car = carBySlug.get(item.carSlug) || null;
    return {
      id: String(item._id),
      carSlug: item.carSlug,
      status: item.status,
      nickname: item.nickname || '',
      ownershipYears: item.ownershipYears || '',
      notes: item.notes || '',
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      car: car
        ? {
            slug: car.slug,
            make: car.make,
            model: car.model,
            generation: car.generation,
            variant: car.variant || '',
            makeSlug: car.makeSlug,
            modelSlug: car.modelSlug,
            generationSlug: car.generationSlug,
            primaryChassisCode: car.primaryChassisCode || null,
            bodyType: car.bodyType,
            years: car.years,
            level: car.level,
            powertrainType: car.powertrainType,
            engineCode: car.engineCode || null,
            photo: car.photos?.[0] || null,
          }
        : null,
    };
  });
}

export async function getMyGarage(req, res, next) {
  try {
    const items = await GarageItem.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();
    const enriched = await attachCarsToItems(items);

    res.status(200).json({
      owner: {
        username: req.user.username,
        displayName: req.user.displayName || req.user.username,
        garagePublic: Boolean(req.user.garagePublic),
      },
      count: enriched.length,
      items: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function addGarageItem(req, res, next) {
  try {
    const { carSlug, status, nickname, ownershipYears, notes } = req.validated.body;
    const normalizedSlug = carSlug.toLowerCase();

    const car = await Car.findOne({ slug: normalizedSlug })
      .select(CAR_SUMMARY_SELECT)
      .lean();
    if (!car) {
      throw new AppError('Vehicle record not found in archive', 404);
    }

    const existing = await GarageItem.findOne({
      userId: req.user._id,
      carSlug: normalizedSlug,
    }).lean();
    if (existing) {
      throw new AppError('This vehicle is already in your garage', 409);
    }

    const created = await GarageItem.create({
      userId: req.user._id,
      carSlug: normalizedSlug,
      status: status || 'saved',
      nickname: nickname || '',
      ownershipYears: ownershipYears || '',
      notes: notes || '',
    });

    const [enriched] = await attachCarsToItems([created.toObject()]);
    res.status(201).json({ item: enriched });
  } catch (err) {
    next(err);
  }
}

export async function updateGarageItem(req, res, next) {
  try {
    const { itemId } = req.validated.params;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      throw new AppError('Invalid garage item identifier', 400);
    }

    const updates = {};
    const { status, nickname, ownershipYears, notes } = req.validated.body;
    if (status !== undefined) updates.status = status;
    if (nickname !== undefined) updates.nickname = nickname;
    if (ownershipYears !== undefined) updates.ownershipYears = ownershipYears;
    if (notes !== undefined) updates.notes = notes;

    const updated = await GarageItem.findOneAndUpdate(
      { _id: itemId, userId: req.user._id },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) {
      throw new AppError('Garage entry not found', 404);
    }

    const [enriched] = await attachCarsToItems([updated]);
    res.status(200).json({ item: enriched });
  } catch (err) {
    next(err);
  }
}

export async function deleteGarageItem(req, res, next) {
  try {
    const { itemId } = req.validated.params;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      throw new AppError('Invalid garage item identifier', 400);
    }

    const deleted = await GarageItem.findOneAndDelete({
      _id: itemId,
      userId: req.user._id,
    }).lean();

    if (!deleted) {
      throw new AppError('Garage entry not found', 404);
    }

    res.status(200).json({ deletedId: String(deleted._id) });
  } catch (err) {
    next(err);
  }
}

export async function getPublicGarage(req, res, next) {
  try {
    const username = req.validated.params.username.toLowerCase();
    const user = await User.findOne({ username, garagePublic: true }).lean();
    if (!user) {
      throw new AppError('Public garage not found or set to private', 404);
    }

    const items = await GarageItem.find({ userId: user._id })
      .sort({ updatedAt: -1 })
      .lean();
    const enriched = await attachCarsToItems(items);

    res.status(200).json({
      owner: {
        username: user.username,
        displayName: user.displayName || user.username,
      },
      count: enriched.length,
      items: enriched,
    });
  } catch (err) {
    next(err);
  }
}
