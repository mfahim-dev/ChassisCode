import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from './env.js';
import { seedAll } from '../seed/index.js';
import { importBasicFromSnapshot } from '../importers/basicImporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

let memoryServer = null;
let dbMode = 'external';

export function getDbMode() {
  return dbMode;
}

export async function connectDB({
  autoSeed = true,
  includeBasic = env.nodeEnv !== 'test',
  forceMemory = false,
} = {}) {
  if (mongoose.connection.readyState === 1) {
    return { mode: dbMode, uri: mongoose.connection.host };
  }

  const useMemory = forceMemory || env.nodeEnv === 'test' || env.useInMemoryDb;

  if (!useMemory) {
    if (!env.mongodbUri) {
      throw new Error('MONGODB_URI is required unless running tests or USE_IN_MEMORY_DB=true');
    }
    await mongoose.connect(env.mongodbUri);
    dbMode = 'external';
    if (autoSeed) {
      await seedAll();
      if (includeBasic) {
        await importBasicFromSnapshot();
      }
    }
    return { mode: dbMode, uri: env.mongodbUri };
  }

  // mongodb-memory-server is a devDependency loaded only for tests / local memory mode
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const downloadDir = path.resolve(serverRoot, '.cache/mongodb-binaries');
  memoryServer = await MongoMemoryServer.create({
    binary: { downloadDir },
  });

  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  dbMode = 'memory';

  if (autoSeed) {
    await seedAll();
    if (includeBasic) {
      await importBasicFromSnapshot();
    }
  }

  return { mode: dbMode, uri };
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
