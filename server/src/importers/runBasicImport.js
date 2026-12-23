import { connectDB, disconnectDB } from '../config/db.js';
import { fetchNhtsaBasicRecords } from './nhtsaVpicClient.js';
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
    console.log('[ChassisCode Import] Fetching basic catalog entries from NHTSA vPIC API...');
    records = await fetchNhtsaBasicRecords({ year: 2024 });
    console.log(`[ChassisCode Import] Fetched ${records.length} unique models from NHTSA vPIC.`);

    if (saveSnapshot) {
      await saveBasicSnapshot(records, {
        snapshotPath: DEFAULT_SNAPSHOT_PATH,
        sourceDoc: NHTSA_VPIC_SOURCE,
        year: 2024,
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
