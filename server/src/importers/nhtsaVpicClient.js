import { slugify } from '../utils/errors.js';

export const DEFAULT_NHTSA_MAKES = [
  // Japanese
  'Toyota',
  'Lexus',
  'Honda',
  'Acura',
  'Nissan',
  'Infiniti',
  'Mazda',
  'Subaru',
  'Mitsubishi',
  'Suzuki',
  // Korean
  'Hyundai',
  'Kia',
  'Genesis',
  // American
  'Ford',
  'Lincoln',
  'Chevrolet',
  'GMC',
  'Cadillac',
  'Buick',
  'Dodge',
  'Ram',
  'Chrysler',
  'Jeep',
  'Tesla',
  'Rivian',
  'Lucid',
  // German
  'Volkswagen',
  'Audi',
  'Porsche',
  'BMW',
  'Mini',
  'Mercedes-Benz',
  // British
  'Land Rover',
  'Jaguar',
  'Aston Martin',
  'Bentley',
  'Rolls-Royce',
  'McLaren',
  'Lotus',
  // Italian
  'Ferrari',
  'Lamborghini',
  'Maserati',
  'Alfa Romeo',
  'Fiat',
  // Swedish / Hypercar
  'Volvo',
  'Polestar',
  'Bugatti',
];

export const DEFAULT_NHTSA_YEARS = [2026, 2025, 2024, 2020, 2015, 2010, 2005, 2000];

const VEHICLE_TYPE_QUERIES = [
  { apiType: 'car', bodyType: 'Passenger Car' },
  { apiType: 'mpv', bodyType: 'SUV / MPV' },
  { apiType: 'truck', bodyType: 'Pickup / Truck' },
];

const MAKE_DISPLAY_MAP = new Map([
  ['bmw', 'BMW'],
  ['gmc', 'GMC'],
  ['mini', 'Mini'],
  ['ram', 'Ram'],
  ['mercedes-benz', 'Mercedes-Benz'],
  ['rolls-royce', 'Rolls-Royce'],
  ['alfa romeo', 'Alfa Romeo'],
  ['aston martin', 'Aston Martin'],
  ['land rover', 'Land Rover'],
  ['mclaren', 'McLaren'],
  ['volkswagen', 'Volkswagen'],
  ['toyota', 'Toyota'],
  ['lexus', 'Lexus'],
  ['honda', 'Honda'],
  ['acura', 'Acura'],
  ['nissan', 'Nissan'],
  ['infiniti', 'Infiniti'],
  ['ford', 'Ford'],
  ['lincoln', 'Lincoln'],
  ['chevrolet', 'Chevrolet'],
  ['cadillac', 'Cadillac'],
  ['buick', 'Buick'],
  ['dodge', 'Dodge'],
  ['chrysler', 'Chrysler'],
  ['jeep', 'Jeep'],
  ['hyundai', 'Hyundai'],
  ['kia', 'Kia'],
  ['genesis', 'Genesis'],
  ['mazda', 'Mazda'],
  ['subaru', 'Subaru'],
  ['mitsubishi', 'Mitsubishi'],
  ['suzuki', 'Suzuki'],
  ['volvo', 'Volvo'],
  ['polestar', 'Polestar'],
  ['audi', 'Audi'],
  ['porsche', 'Porsche'],
  ['jaguar', 'Jaguar'],
  ['bentley', 'Bentley'],
  ['lotus', 'Lotus'],
  ['ferrari', 'Ferrari'],
  ['lamborghini', 'Lamborghini'],
  ['maserati', 'Maserati'],
  ['fiat', 'Fiat'],
  ['bugatti', 'Bugatti'],
  ['tesla', 'Tesla'],
  ['rivian', 'Rivian'],
  ['lucid', 'Lucid'],
]);

export function formatMakeName(rawName, fallback = '') {
  const cleaned = String(rawName || fallback || '').trim();
  if (!cleaned) return '';
  const mapped = MAKE_DISPLAY_MAP.get(cleaned.toLowerCase());
  if (mapped) return mapped;
  return cleaned
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((part) => (part.length > 0 && /[a-z]/.test(part[0]) ? part[0].toUpperCase() + part.slice(1) : part))
    .join('');
}

async function fetchModelsForMakeYearType(make, year, apiType) {
  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(
    make
  )}/modelyear/${encodeURIComponent(year)}/vehicletype/${encodeURIComponent(apiType)}?format=json`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'ChassisCode/2.0 (open-catalog-importer)' },
      });

      if (!response.ok) {
        if (attempt === 0 && response.status >= 500) continue;
        return [];
      }

      const data = await response.json();
      if (!data || !Array.isArray(data.Results)) return [];
      return data.Results;
    } catch {
      if (attempt === 1) return [];
    }
  }
  return [];
}

async function runWithConcurrency(tasks, limit = 10) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < tasks.length) {
      const current = index;
      index += 1;
      results[current] = await tasks[current]();
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export async function fetchNhtsaBasicRecords({
  makes = DEFAULT_NHTSA_MAKES,
  years = DEFAULT_NHTSA_YEARS,
  concurrency = 10,
} = {}) {
  const deduped = new Map();
  const tasks = [];

  for (const makeQuery of makes) {
    for (const year of years) {
      for (const { apiType, bodyType } of VEHICLE_TYPE_QUERIES) {
        tasks.push(async () => {
          const rows = await fetchModelsForMakeYearType(makeQuery, year, apiType);
          return { makeQuery, year, bodyType, rows };
        });
      }
    }
  }

  const batches = await runWithConcurrency(tasks, concurrency);

  for (const { makeQuery, year, bodyType, rows } of batches) {
    for (const row of rows) {
      const make = formatMakeName(row.Make_Name, makeQuery);
      const model = String(row.Model_Name || '').trim();
      if (!make || !model) continue;

      const makeSlug = slugify(make);
      const modelSlug = slugify(model);
      if (!makeSlug || !modelSlug) continue;

      const key = `${makeSlug}:${modelSlug}`;
      const existing = deduped.get(key);

      if (existing) {
        if (year < existing.years.start) existing.years.start = year;
        if (year > existing.years.end) existing.years.end = year;
      } else {
        deduped.set(key, {
          make,
          model,
          generation: 'Catalog',
          years: { start: year, end: year },
          bodyType,
          region: 'US (NHTSA vPIC)',
          externalId: `nhtsa-vpic:${row.Make_ID}:${row.Model_ID}`,
          makeId: row.Make_ID,
          modelId: row.Model_ID,
        });
      }
    }
  }

  return Array.from(deduped.values()).sort((a, b) => {
    const makeCmp = a.make.localeCompare(b.make);
    if (makeCmp !== 0) return makeCmp;
    return a.model.localeCompare(b.model);
  });
}
