import { DEFAULT_SNAPSHOT_PATH, loadBasicSnapshot } from './basicImporter.js';
import {
  DEFAULT_WIKIDATA_SNAPSHOT_PATH,
  fetchWikidataEnrichment,
  saveWikidataSnapshot,
} from './wikidataEnricher.js';

async function main() {
  const basic = await loadBasicSnapshot(DEFAULT_SNAPSHOT_PATH);
  console.log(
    `[ChassisCode Wikidata] Enriching ${basic.records.length} basic catalog entries via Wikidata SPARQL (CC0)...`
  );

  const bySlug = await fetchWikidataEnrichment(basic.records);
  const count = Object.keys(bySlug).length;
  if (count === 0) {
    throw new Error('Wikidata returned 0 matches — aborting without overwriting snapshot.');
  }

  let withPhoto = 0;
  let withDims = 0;
  let withWeight = 0;
  for (const item of Object.values(bySlug)) {
    if (item.photo) withPhoto += 1;
    if (item.specs?.lengthMm && item.specs?.widthMm) withDims += 1;
    if (item.specs?.weightKg) withWeight += 1;
  }

  await saveWikidataSnapshot(bySlug, { snapshotPath: DEFAULT_WIKIDATA_SNAPSHOT_PATH });
  console.log(
    `[ChassisCode Wikidata] Saved ${count} enriched models (${withPhoto} with licensed photos, ${withDims} with dimensions, ${withWeight} with curb weight) to ${DEFAULT_WIKIDATA_SNAPSHOT_PATH}`
  );
}

main().catch((err) => {
  console.error('[ChassisCode Wikidata] Failed:', err);
  process.exit(1);
});
