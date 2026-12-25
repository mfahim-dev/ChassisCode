import { Source, Engine, Car } from '../models/index.js';
import { phase1Sources, phase1Engines, phase1Cars } from './data/phase1Data.js';
import { phase2Sources, phase2Engines, phase2Cars } from './data/phase2VerifiedData.js';
import { phase3Sources, phase3Engines, phase3Cars } from './data/phase3IconsData.js';

function inferSourceName(pageUrl = '') {
  const lower = String(pageUrl).toLowerCase();
  if (lower.includes('wikimedia.org') || lower.includes('wikipedia.org')) return 'Wikimedia Commons';
  if (lower.includes('unsplash.com')) return 'Unsplash';
  if (lower.includes('pexels.com')) return 'Pexels';
  return 'Verified Source';
}

function normalizeSeedPhotos(photos = [], defaultCategory = 'identity') {
  if (!Array.isArray(photos)) return [];
  return photos.map((photo) => ({
    ...photo,
    sourceName: photo.sourceName || inferSourceName(photo.pageUrl || photo.url),
    attributionRequired: photo.attributionRequired ?? true,
    category: photo.category || defaultCategory,
    verificationStatus: photo.verificationStatus || 'verified',
    focalPoint: photo.focalPoint || '50% 58%',
    aspectRatio: photo.aspectRatio || '16/10',
    dominantColor: photo.dominantColor || '#0B2F55',
  }));
}

export async function seedAll() {
  const allSources = [...phase1Sources, ...phase2Sources, ...phase3Sources];
  const allEngines = [...phase1Engines, ...phase2Engines, ...phase3Engines];
  const allCars = [...phase1Cars, ...phase2Cars, ...phase3Cars];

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
    const enginePayload = {
      ...eng,
      photos: normalizeSeedPhotos(eng.photos, 'engine'),
    };
    const doc = await Engine.findOneAndUpdate(
      { code: eng.code },
      { $set: enginePayload },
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
      photos: normalizeSeedPhotos(car.photos, 'identity'),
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
