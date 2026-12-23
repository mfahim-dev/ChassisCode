import { Router } from 'express';
import { z } from 'zod';
import { listEngines, getEngineByCode } from '../controllers/engineController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', listEngines);
router.get('/:code', validate({ params: z.object({ code: z.string().min(1) }) }), getEngineByCode);

export default router;
