import { slugify } from '../utils/errors.js';

export const DEFAULT_NHTSA_MAKES = [
  'Toyota',
  'Honda',
  'Nissan',
  'Ford',
  'Chevrolet',
  'Volkswagen',
  'BMW',
  'Mercedes-Benz',
  'Hyundai',
  'Kia',
  'Mazda',
  'Subaru',
  'Volvo',
  'Audi',
  'Jeep',
  'Tesla',
];

const VEHICLE_TYPE_QUERIES = [
  { apiType: 'car', bodyType: 'Passenger Car' },
  { apiType: 'mpv', bodyType: 'SUV / MPV' },
  { apiType: 'truck', bodyType: 'Pickup / Truck' },
];

const MAKE_DISPLAY_MAP = new Map([
  ['bmw', 'BMW'],
  ['mercedes-benz', 'Mercedes-Benz'],
  ['volkswagen', 'Volkswagen'],
  ['toyota', 'Toyota'],
  ['honda', 'Honda'],
  ['nissan', 'Nissan'],
  ['ford', 'Ford'],
  ['chevrolet', 'Chevrolet'],
  ['hyundai', 'Hyundai'],
  ['kia', 'Kia'],
  ['mazda', 'Mazda'],
  ['subaru', 'Subaru'],
  ['volvo', 'Volvo'],
  ['audi', 'Audi'],
  ['jeep', 'Jeep'],
  ['tesla', 'Tesla'],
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

  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'ChassisCode/2.0 (open-catalog-importer)' },
  });

  if (!response.ok) {
    throw new Error(`NHTSA vPIC HTTP ${response.status} for ${make} (${year}, ${apiType})`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.Results)) {
    throw new Error(`Unexpected NHTSA vPIC payload for ${make} (${year}, ${apiType})`);
  }

  return data.Results;
}

export async function fetchNhtsaBasicRecords({
  makes = DEFAULT_NHTSA_MAKES,
  year = 2024,
} = {}) {
  const deduped = new Map();
  const generation = `MY${year}`;

  for (const makeQuery of makes) {
    for (const { apiType, bodyType } of VEHICLE_TYPE_QUERIES) {
      const results = await fetchModelsForMakeYearType(makeQuery, year, apiType);

      for (const row of results) {
        const make = formatMakeName(row.Make_Name, makeQuery);
        const model = String(row.Model_Name || '').trim();
        if (!make || !model) continue;

        const makeSlug = slugify(make);
        const modelSlug = slugify(model);
        if (!makeSlug || !modelSlug) continue;

        const key = `${makeSlug}:${modelSlug}`;
        if (deduped.has(key)) continue;

        deduped.set(key, {
          make,
          model,
          generation,
          years: { start: year, end: year },
          bodyType,
          region: 'US (NHTSA vPIC)',
          externalId: `nhtsa-vpic:${row.Make_ID}:${row.Model_ID}:${year}`,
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
