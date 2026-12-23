import { Source, Engine, Car } from '../models/index.js';
import { phase1Sources, phase1Engines, phase1Cars } from './data/phase1Data.js';
import { phase2Sources, phase2Engines, phase2Cars } from './data/phase2VerifiedData.js';

export async function seedAll() {
  const allSources = [...phase1Sources, ...phase2Sources];
  const allEngines = [...phase1Engines, ...phase2Engines];
  const allCars = [...phase1Cars, ...phase2Cars];

  // 1. Upsert Sources
  for (const src of allSources) {
    await Source.findOneAndUpdate(
      { sourceId: src.sourceId },
      { $set: src },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // 2. Upsert Engines
  const engineMap = new Map();
  for (const eng of allEngines) {
    const doc = await Engine.findOneAndUpdate(
      { code: eng.code },
      { $set: eng },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    engineMap.set(eng.code, doc);
  }

  // 3. Upsert Cars (never overwrite a verified car with a basic record)
  for (const car of allCars) {
    const engineDoc = car.engineCode ? engineMap.get(car.engineCode) : null;
    const payload = {
      ...car,
      engineRef: engineDoc ? engineDoc._id : null,
    };

    const existing = await Car.findOne({ slug: car.slug }).select('level');
    if (existing && existing.level === 'verified' && car.level === 'basic') {
      continue;
    }

    await Car.findOneAndUpdate(
      { slug: car.slug },
      { $set: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  return {
    sources: await Source.countDocuments(),
    engines: await Engine.countDocuments(),
    cars: await Car.countDocuments(),
  };
}
