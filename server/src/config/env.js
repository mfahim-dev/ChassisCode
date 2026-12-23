import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
