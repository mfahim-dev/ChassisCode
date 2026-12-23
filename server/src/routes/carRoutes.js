import { Router } from 'express';
import { z } from 'zod';
import { listCars, getCarByPath } from '../controllers/carController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const listCarsQuery = z.object({
  q: z.string().max(120).optional(),
  level: z.enum(['basic', 'verified']).optional(),
  bodyType: z.string().max(60).optional(),
  powertrainType: z.enum(['ICE', 'Hybrid', 'EV', 'Unknown']).optional(),
  make: z.string().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

const carPathParams = z.object({
  make: z.string().min(1),
  model: z.string().min(1),
  generation: z.string().min(1),
});

router.get('/', validate({ query: listCarsQuery }), listCars);
router.get('/:make/:model/:generation', validate({ params: carPathParams }), getCarByPath);

export default router;
