import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { z } from 'zod';
import { env } from './config/env.js';
import { getDbMode } from './config/db.js';
import carRoutes from './routes/carRoutes.js';
import engineRoutes from './routes/engineRoutes.js';
import compareRoutes from './routes/compareRoutes.js';
import familyTreeRoutes from './routes/familyTreeRoutes.js';
import correctionRoutes from './routes/correctionRoutes.js';
import authRoutes from './routes/authRoutes.js';
import garageRoutes from './routes/garageRoutes.js';
import seoRoutes from './routes/seoRoutes.js';
import { mountSeoSpa } from './middleware/seoSpa.js';
import { resolveChassisCode } from './controllers/carController.js';
import { validate } from './middleware/validate.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'ChassisCode API',
      version: '2.0.0',
      dbMode: getDbMode(),
    });
  });

  app.use('/api/cars', carRoutes);
  app.get('/api/c/:code', validate({ params: z.object({ code: z.string().min(1) }) }), resolveChassisCode);
  app.use('/api/engines', engineRoutes);
  app.use('/api/compare', compareRoutes);
  app.use('/api/family-tree', familyTreeRoutes);
  app.use('/api/corrections', correctionRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/garage', garageRoutes);
  app.use('/', seoRoutes);
  mountSeoSpa(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
