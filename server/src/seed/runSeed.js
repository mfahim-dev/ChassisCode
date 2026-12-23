import { connectDB, disconnectDB } from '../config/db.js';
import { seedAll } from './index.js';

async function main() {
  const { mode } = await connectDB({ autoSeed: false });
  const counts = await seedAll();
  console.log(`[ChassisCode Seed] Completed in ${mode} mode:`, counts);
  await disconnectDB();
}

main().catch((err) => {
  console.error('[ChassisCode Seed] Failed:', err);
  process.exit(1);
});
