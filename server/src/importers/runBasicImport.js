import { connectDB, disconnectDB } from '../config/db.js';
import {
  DEFAULT_NHTSA_MAKES,
  DEFAULT_NHTSA_YEARS,
  fetchNhtsaBasicRecords,
} from './nhtsaVpicClient.js';
import {
  DEFAULT_SNAPSHOT_PATH,
  NHTSA_VPIC_SOURCE,
  importBasicFromSnapshot,
  importBasicRecords,
  saveBasicSnapshot,
} from './basicImporter.js';

async function main() {
  const args = new Set(process.argv.slice(2));
  const useLive = args.has('--live');
  const saveSnapshot = args.has('--save-snapshot');

  let records = null;
  if (useLive) {
    console.log(
      `[ChassisCode Import] Fetching basic catalog entries from NHTSA vPIC API (${DEFAULT_NHTSA_MAKES.length} makes × ${DEFAULT_NHTSA_YEARS.length} model years)...`
    );
    records = await fetchNhtsaBasicRecords({
      makes: DEFAULT_NHTSA_MAKES,
      years: DEFAULT_NHTSA_YEARS,
    });
    console.log(`[ChassisCode Import] Fetched ${records.length} unique models from NHTSA vPIC.`);

    if (records.length === 0) {
      throw new Error('NHTSA vPIC returned 0 records — aborting without overwriting snapshot.');
    }

    if (saveSnapshot) {
      await saveBasicSnapshot(records, {
        snapshotPath: DEFAULT_SNAPSHOT_PATH,
        sourceDoc: NHTSA_VPIC_SOURCE,
        year: `${Math.min(...DEFAULT_NHTSA_YEARS)}-${Math.max(...DEFAULT_NHTSA_YEARS)}`,
      });
      console.log(`[ChassisCode Import] Saved snapshot to ${DEFAULT_SNAPSHOT_PATH}`);
    }
  }

  const { mode } = await connectDB({ autoSeed: false, includeBasic: false });
  const summary = useLive
    ? await importBasicRecords(records, { provider: 'nhtsa-vpic', sourceDoc: NHTSA_VPIC_SOURCE })
    : await importBasicFromSnapshot(DEFAULT_SNAPSHOT_PATH);

  console.log(`[ChassisCode Import] Completed (${useLive ? 'live' : 'snapshot'}, db: ${mode}):`, summary);
  await disconnectDB();
}

main().catch((err) => {
  console.error('[ChassisCode Import] Failed:', err);
  process.exit(1);
});
