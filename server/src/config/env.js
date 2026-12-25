import 'dotenv/config';

const DEV_AUTH_SECRET = 'chassiscode-dev-secret-change-in-production';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  authSecret: process.env.AUTH_SECRET?.trim() || DEV_AUTH_SECRET,
  authTokenTtlDays: Number(process.env.AUTH_TOKEN_TTL_DAYS) || 14,
  siteUrl: (process.env.SITE_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, ''),
  serveClient: process.env.SERVE_CLIENT === 'true',
};

export function assertProductionEnv() {
  if (env.nodeEnv !== 'production') return;
  if (env.authSecret === DEV_AUTH_SECRET || env.authSecret.length < 24) {
    throw new Error(
      'AUTH_SECRET must be set to a strong random string (at least 24 chars) when NODE_ENV=production'
    );
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be configured when NODE_ENV=production');
  }
}
