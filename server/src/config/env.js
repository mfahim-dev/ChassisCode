import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  authSecret: process.env.AUTH_SECRET?.trim() || 'chassiscode-dev-secret-change-in-production',
  authTokenTtlDays: Number(process.env.AUTH_TOKEN_TTL_DAYS) || 14,
};
