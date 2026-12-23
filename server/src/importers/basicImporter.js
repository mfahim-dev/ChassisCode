import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Car, Source } from '../models/index.js';
import { slugify } from '../utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_SNAPSHOT_PATH = path.resolve(__dirname, 'snapshots/nhtsaBasicSnapshot.json');

export const NHTSA_VPIC_SOURCE = {
  sourceId: 'src_nhtsa_vpic',
  title: 'NHTSA vPIC — Vehicle Product Information Catalog API',
  publisher: 'National Highway Traffic Safety Administration (U.S. DOT)',
  url: 'https://vpic.nhtsa.dot.gov/api/',
  dateAccessed: '2026-12-23',
  type: 'official',
  notes:
    'U.S. federal public-domain make, model, model year, and vehicle type catalog. Basic entries carry catalog identity only; technical specs remain Not verified until individually sourced.',
};

export async function importBasicRecords(
  records,
  { provider = 'nhtsa-vpic', sourceDoc = NHTSA_VPIC_SOURCE } = {}
) {
  await Source.findOneAndUpdate(
    { sourceId: sourceDoc.sourceId },
    { $set: sourceDoc },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  let processed = 0;
  let inserted = 0;
  let updated = 0;
  let skippedVerified = 0;
  let skippedInvalid = 0;
  const importedAt = new Date();

  for (const rec of records) {
    processed += 1;
    const make = String(rec?.make || '').trim();
    const model = String(rec?.model || '').trim();
    const generation = String(rec?.generation || '').trim();
    const makeSlug = slugify(make);
    const modelSlug = slugify(model);
    const generationSlug = slugify(generation);

    if (!make || !model || !generation || !makeSlug || !modelSlug || !generationSlug) {
      skippedInvalid += 1;
      continue;
    }

    const slug = `${makeSlug}-${modelSlug}-${generationSlug}`;

    const existing = await Car.findOne({
      $or: [{ slug }, { makeSlug, modelSlug, generationSlug }],
    }).select('_id level');

    if (existing && existing.level === 'verified') {
      skippedVerified += 1;
      continue;
    }

    const yearsStart = Number.isInteger(rec?.years?.start) ? rec.years.start : 2024;
    const yearsEnd =
      rec?.years?.end === null || Number.isInteger(rec?.years?.end) ? rec.years.end : yearsStart;

    const catalogFields = {
      make,
      model,
      generation,
      variant: String(rec?.variant || '').trim(),
      makeSlug,
      modelSlug,
      generationSlug,
      slug,
      bodyType: String(rec?.bodyType || 'Passenger Car').trim(),
      years: { start: yearsStart, end: yearsEnd },
      region: String(rec?.region || 'US (NHTSA vPIC)').trim(),
      level: 'basic',
      importSource: {
        provider,
        externalId: String(rec?.externalId || slug),
        sourceId: sourceDoc.sourceId,
        importedAt,
      },
    };

    if (existing) {
      await Car.updateOne({ _id: existing._id, level: 'basic' }, { $set: catalogFields });
      updated += 1;
    } else {
      await Car.create({
        ...catalogFields,
        primaryChassisCode: null,
        chassisCodes: [],
        normalizedCodes: [],
        powertrainType: 'Unknown',
        engineCode: null,
        engineRef: null,
        drivetrain: { value: null },
        transmission: { value: null },
        specs: {
          power: { value: null },
          torque: { value: null },
          weightKg: { value: null },
          zeroTo100Sec: { value: null },
          topSpeedKmh: { value: null },
          lengthMm: { value: null },
          widthMm: { value: null },
          heightMm: { value: null },
          wheelbaseMm: { value: null },
          batteryKwh: { value: null },
          chargingArchitecture: { value: null },
        },
        marketNotes: [],
        photos: [],
      });
      inserted += 1;
    }
  }

  const totalCars = await Car.countDocuments();
  return {
    processed,
    inserted,
    updated,
    skippedVerified,
    skippedInvalid,
    totalCars,
  };
}

export async function loadBasicSnapshot(snapshotPath = DEFAULT_SNAPSHOT_PATH) {
  const raw = await fs.readFile(snapshotPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.records)) {
    throw new Error(`Invalid basic snapshot format at ${snapshotPath}`);
  }
  return parsed;
}

export async function saveBasicSnapshot(
  records,
  { snapshotPath = DEFAULT_SNAPSHOT_PATH, sourceDoc = NHTSA_VPIC_SOURCE, year = 2024 } = {}
) {
  await fs.mkdir(path.dirname(snapshotPath), { recursive: true });
  const payload = {
    provider: 'nhtsa-vpic',
    year,
    fetchedAt: new Date().toISOString(),
    source: sourceDoc,
    count: records.length,
    records,
  };
  await fs.writeFile(snapshotPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

export async function importBasicFromSnapshot(snapshotPath = DEFAULT_SNAPSHOT_PATH) {
  const snapshot = await loadBasicSnapshot(snapshotPath);
  return importBasicRecords(snapshot.records, {
    provider: snapshot.provider || 'nhtsa-vpic',
    sourceDoc: snapshot.source || NHTSA_VPIC_SOURCE,
  });
}
