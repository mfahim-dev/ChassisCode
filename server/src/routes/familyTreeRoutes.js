import { Router } from 'express';
import { z } from 'zod';
import { getFamilyTree } from '../controllers/familyTreeController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const querySchema = z.object({
  make: z.string().trim().max(60).optional(),
});

router.get('/', validate({ query: querySchema }), getFamilyTree);

export default router;
