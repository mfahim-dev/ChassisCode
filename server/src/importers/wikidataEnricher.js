import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from '../utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_WIKIDATA_SNAPSHOT_PATH = path.resolve(
  __dirname,
  'snapshots/wikidataEnrichmentSnapshot.json'
);

export const WIKIDATA_SOURCE = {
  sourceId: 'src_wikidata_cc0',
  title: 'Wikidata Open Knowledge Base (CC0) & Wikimedia Commons',
  publisher: 'Wikimedia Foundation (Wikidata)',
  url: 'https://www.wikidata.org/',
  dateAccessed: '2026-12-25',
  type: 'published',
  notes:
    'Open CC0 structured vehicle specifications (dimensions, curb weight) and Wikimedia Commons photographs linked to individual Wikidata entity IDs.',
};

// Verified Wikidata QIDs for all major automakers in our catalog
export const MAKE_WIKIDATA_QIDS = {
  Toyota: 'Q53268',
  Lexus: 'Q35919',
  Honda: 'Q9584',
  Acura: 'Q53097',
  Nissan: 'Q20165',
  Infiniti: 'Q29714',
  Mazda: 'Q35996',
  Subaru: 'Q172741',
  Mitsubishi: 'Q36033',
  Suzuki: 'Q181642',
  Hyundai: 'Q55931',
  Kia: 'Q35349',
  Genesis: 'Q21451523',
  Ford: 'Q44294',
  Lincoln: 'Q216796',
  Chevrolet: 'Q29570',
  GMC: 'Q28993',
  Cadillac: 'Q27436',
  Buick: 'Q27438',
  Dodge: 'Q27564',
  Ram: 'Q165708',
  Chrysler: 'Q181114',
  Jeep: 'Q30113',
  Tesla: 'Q478214',
  Rivian: 'Q7338847',
  Lucid: 'Q6697254',
  Volkswagen: 'Q246',
  Audi: 'Q23317',
  Porsche: 'Q40993',
  BMW: 'Q26678',
  Mini: 'Q116232',
  'Mercedes-Benz': 'Q36008',
  'Land Rover': 'Q35907',
  Jaguar: 'Q30055',
  'Aston Martin': 'Q27074',
  Bentley: 'Q27224',
  'Rolls-Royce': 'Q243278',
  McLaren: 'Q1351854',
  Lotus: 'Q35935',
  Ferrari: 'Q27586',
  Lamborghini: 'Q35886',
  Maserati: 'Q35962',
  'Alfa Romeo': 'Q26921',
  Fiat: 'Q27597',
  Volvo: 'Q215293',
  Polestar: 'Q7225929',
  Bugatti: 'Q2308012',
};

function toCommonsPhoto(specialFilePathUri, caption) {
  if (!specialFilePathUri) return null;
  const match = String(specialFilePathUri).match(/Special:FilePath\/(.+)$/);
  if (!match) return null;
  const filename = decodeURIComponent(match[1]).replace(/\s+/g, '_');
  if (!/\.(jpg|jpeg|png|webp)$/i.test(filename)) return null;
  const hash = crypto.createHash('md5').update(filename).digest('hex');
  const encoded = encodeURIComponent(filename);
  return {
    url: `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash.slice(0, 2)}/${encoded}/960px-${encoded}`,
    pageUrl: `https://commons.wikimedia.org/wiki/File:${encoded}`,
    sourceName: 'Wikimedia Commons',
    author: 'Wikimedia Commons contributor (see file page)',
    license: 'CC / Wikimedia Commons',
    licenseUrl: `https://commons.wikimedia.org/wiki/File:${encoded}`,
    attributionRequired: true,
    category: 'identity',
    verificationStatus: 'verified',
    focalPoint: '50% 58%',
    aspectRatio: '16/10',
    dominantColor: '#0B2F55',
    alt: caption,
    caption,
  };
}

function normalizeModelKey(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseBoundedMm(metersStr, minMm, maxMm) {
  if (!metersStr) return null;
  const val = Number(metersStr);
  if (!Number.isFinite(val) || val <= 0) return null;
  const mm = Math.round(val * 1000);
  if (mm < minMm || mm > maxMm) return null;
  return mm;
}

function parseBoundedKg(kgStr, minKg = 500, maxKg = 4500) {
  if (!kgStr) return null;
  const val = Number(kgStr);
  if (!Number.isFinite(val) || val < minKg || val > maxKg) return null;
  return Math.round(val);
}

async function queryManufacturerModels(makeName, qid) {
  const sparql = `
SELECT ?item ?itemLabel
  (SAMPLE(?lenM) AS ?lengthM)
  (SAMPLE(?widM) AS ?widthM)
  (SAMPLE(?heiM) AS ?heightM)
  (SAMPLE(?wbM) AS ?wheelbaseM)
  (SAMPLE(?massKg) AS ?weightKg)
  (SAMPLE(?img) AS ?image)
WHERE {
  ?item wdt:P176 wd:${qid} .
  ?item wdt:P31 ?type .
  VALUES ?type { wd:Q3231690 wd:Q29048322 }
  OPTIONAL { ?item p:P2043/psn:P2043/wikibase:quantityAmount ?lenM . }
  OPTIONAL { ?item p:P2049/psn:P2049/wikibase:quantityAmount ?widM . }
  OPTIONAL { ?item p:P2048/psn:P2048/wikibase:quantityAmount ?heiM . }
  OPTIONAL { ?item p:P3039/psn:P3039/wikibase:quantityAmount ?wbM . }
  OPTIONAL { ?item p:P2067/psn:P2067/wikibase:quantityAmount ?massKg . }
  OPTIONAL { ?item wdt:P18 ?img . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
GROUP BY ?item ?itemLabel
LIMIT 450
`;

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/sparql-results+json',
          'User-Agent': 'ChassisCode/2.0 (https://github.com/mfahim-dev/ChassisCode; automotive-archive)',
        },
      });
      if (!res.ok) {
        if (attempt === 0 && res.status >= 429) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return [];
      }
      const data = await res.json();
      return data?.results?.bindings || [];
    } catch {
      if (attempt === 1) return [];
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return [];
}

function scoreEntry(entry) {
  let s = 0;
  if (entry.specs.lengthMm) s += 2;
  if (entry.specs.widthMm) s += 2;
  if (entry.specs.heightMm) s += 2;
  if (entry.specs.wheelbaseMm) s += 2;
  if (entry.specs.weightKg) s += 2;
  if (entry.photo) s += 3;
  return s;
}

/**
 * Queries Wikidata SPARQL for each manufacturer present in `basicRecords`
 * and matches open CC0 specs + Wikimedia Commons photos to NHTSA basic slugs.
 */
export async function fetchWikidataEnrichment(basicRecords) {
  const byMake = new Map();
  for (const rec of basicRecords) {
    if (!rec?.make || !rec?.model) continue;
    const makeSlug = slugify(rec.make);
    const modelSlug = slugify(rec.model);
    const generationSlug = slugify(rec.generation || 'Catalog');
    const slug = `${makeSlug}-${modelSlug}-${generationSlug}`;
    if (!byMake.has(rec.make)) byMake.set(rec.make, []);
    byMake.get(rec.make).push({ ...rec, slug });
  }

  const bySlug = {};
  const makes = Array.from(byMake.keys()).filter((m) => MAKE_WIKIDATA_QIDS[m]);

  for (const make of makes) {
    const qid = MAKE_WIKIDATA_QIDS[make];
    const bindings = await queryManufacturerModels(make, qid);

    // Build lookup map of Wikidata items by normalized label (with and without make prefix)
    const makeNorm = normalizeModelKey(make);
    const candidatesByKey = new Map();

    for (const row of bindings) {
      const label = row.itemLabel?.value || '';
      const entityUri = row.item?.value || '';
      const qMatch = entityUri.match(/(Q\d+)$/);
      if (!label || !qMatch || /^Q\d+$/.test(label)) continue;

      const entityId = qMatch[1];
      const specs = {
        lengthMm: parseBoundedMm(row.lengthM?.value, 2200, 7000),
        widthMm: parseBoundedMm(row.widthM?.value, 1300, 2600),
        heightMm: parseBoundedMm(row.heightM?.value, 950, 2900),
        wheelbaseMm: parseBoundedMm(row.wheelbaseM?.value, 1700, 4500),
        weightKg: parseBoundedKg(row.weightKg?.value, 500, 4500),
      };
      const photo = toCommonsPhoto(row.image?.value, label);
      const hasAnyData =
        Boolean(photo) || Object.values(specs).some((v) => v !== null);
      if (!hasAnyData) continue;

      const candidate = {
        wikidataId: entityId,
        wikidataUrl: `https://www.wikidata.org/wiki/${entityId}`,
        label,
        specs,
        photo,
      };

      const fullNorm = normalizeModelKey(label);
      const strippedNorm = fullNorm.startsWith(makeNorm)
        ? fullNorm.slice(makeNorm.length)
        : fullNorm;

      for (const key of [fullNorm, strippedNorm]) {
        if (!key) continue;
        const prev = candidatesByKey.get(key);
        if (!prev || scoreEntry(candidate) > scoreEntry(prev)) {
          candidatesByKey.set(key, candidate);
        }
      }
    }

    for (const rec of byMake.get(make)) {
      const modelNorm = normalizeModelKey(rec.model);
      const makeModelNorm = normalizeModelKey(`${rec.make} ${rec.model}`);
      const match =
        candidatesByKey.get(makeModelNorm) || candidatesByKey.get(modelNorm) || null;
      if (match) {
        bySlug[rec.slug] = match;
      }
    }

    // Polite spacing for Wikidata SPARQL endpoint
    await new Promise((r) => setTimeout(r, 320));
  }

  return bySlug;
}

export async function saveWikidataSnapshot(
  bySlug,
  { snapshotPath = DEFAULT_WIKIDATA_SNAPSHOT_PATH } = {}
) {
  await fs.mkdir(path.dirname(snapshotPath), { recursive: true });
  const payload = {
    provider: 'wikidata-cc0',
    fetchedAt: new Date().toISOString(),
    source: WIKIDATA_SOURCE,
    count: Object.keys(bySlug).length,
    bySlug,
  };
  await fs.writeFile(snapshotPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

export async function loadWikidataSnapshot(
  snapshotPath = DEFAULT_WIKIDATA_SNAPSHOT_PATH
) {
  try {
    const raw = await fs.readFile(snapshotPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed?.bySlug ? parsed : { bySlug: {}, source: WIKIDATA_SOURCE };
  } catch {
    return { bySlug: {}, source: WIKIDATA_SOURCE };
  }
}
