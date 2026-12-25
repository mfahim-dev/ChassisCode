import { env, assertProductionEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  assertProductionEnv();
  const { mode } = await connectDB({ autoSeed: true });
  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`[ChassisCode API] Listening on http://localhost:${env.port} (db: ${mode})`);
  });

  const shutdown = async () => {
    console.log('[ChassisCode API] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[ChassisCode API] Fatal startup error:', err);
  process.exit(1);
});
