import { Router } from 'express';
import { z } from 'zod';
import { compareCars } from '../controllers/compareController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const compareQuery = z.object({
  cars: z.string().min(3).max(260),
});

router.get('/', validate({ query: compareQuery }), compareCars);

export default router;
