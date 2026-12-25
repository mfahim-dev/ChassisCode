import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Car, Source } from '../models/index.js';
import { slugify } from '../utils/errors.js';
import {
  DEFAULT_WIKIDATA_SNAPSHOT_PATH,
  WIKIDATA_SOURCE,
  loadWikidataSnapshot,
} from './wikidataEnricher.js';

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

function wikidataSpecField(value, unit, wikidataId) {
  if (value === null || value === undefined) return { value: null };
  return {
    value,
    unit,
    sourceId: WIKIDATA_SOURCE.sourceId,
    confidence: 'published',
    market: 'Global',
    notes: `Wikidata entity ${wikidataId} (CC0)`,
  };
}

export async function importBasicRecords(
  records,
  {
    provider = 'nhtsa-vpic',
    sourceDoc = NHTSA_VPIC_SOURCE,
    wikidataBySlug = {},
    wikidataSource = WIKIDATA_SOURCE,
  } = {}
) {
  await Source.findOneAndUpdate(
    { sourceId: sourceDoc.sourceId },
    { $set: sourceDoc },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (wikidataBySlug && Object.keys(wikidataBySlug).length > 0) {
    await Source.findOneAndUpdate(
      { sourceId: wikidataSource.sourceId },
      { $set: wikidataSource },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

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

    const enrichment = wikidataBySlug?.[slug] || null;
    const enrichedSpecs = enrichment
      ? {
          power: { value: null },
          torque: { value: null },
          weightKg: wikidataSpecField(enrichment.specs?.weightKg, 'kg', enrichment.wikidataId),
          zeroTo100Sec: { value: null },
          topSpeedKmh: { value: null },
          lengthMm: wikidataSpecField(enrichment.specs?.lengthMm, 'mm', enrichment.wikidataId),
          widthMm: wikidataSpecField(enrichment.specs?.widthMm, 'mm', enrichment.wikidataId),
          heightMm: wikidataSpecField(enrichment.specs?.heightMm, 'mm', enrichment.wikidataId),
          wheelbaseMm: wikidataSpecField(enrichment.specs?.wheelbaseMm, 'mm', enrichment.wikidataId),
          batteryKwh: { value: null },
          chargingArchitecture: { value: null },
        }
      : {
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
        };

    const enrichedPhotos = enrichment?.photo
      ? [
          {
            ...enrichment.photo,
            alt: enrichment.photo.alt || enrichment.photo.caption || `${make} ${model}`,
          },
        ]
      : [];
    const enrichedNotes = enrichment
      ? [
          `Open-data dimensions & photography linked from Wikidata (${enrichment.wikidataId}: ${enrichment.wikidataUrl}).`,
        ]
      : [];

    if (existing) {
      await Car.updateOne(
        { _id: existing._id, level: 'basic' },
        {
          $set: {
            ...catalogFields,
            specs: enrichedSpecs,
            photos: enrichedPhotos,
            marketNotes: enrichedNotes,
          },
        }
      );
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
        specs: enrichedSpecs,
        marketNotes: enrichedNotes,
        photos: enrichedPhotos,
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

export async function importBasicFromSnapshot(
  snapshotPath = DEFAULT_SNAPSHOT_PATH,
  wikidataSnapshotPath = DEFAULT_WIKIDATA_SNAPSHOT_PATH
) {
  const snapshot = await loadBasicSnapshot(snapshotPath);
  const wikidata = await loadWikidataSnapshot(wikidataSnapshotPath);
  return importBasicRecords(snapshot.records, {
    provider: snapshot.provider || 'nhtsa-vpic',
    sourceDoc: snapshot.source || NHTSA_VPIC_SOURCE,
    wikidataBySlug: wikidata.bySlug || {},
    wikidataSource: wikidata.source || WIKIDATA_SOURCE,
  });
}
