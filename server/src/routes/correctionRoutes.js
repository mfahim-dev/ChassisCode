import { Router } from 'express';
import { z } from 'zod';
import { createCorrection, listCorrections } from '../controllers/correctionController.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimit.js';

const router = Router();

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const createBodySchema = z.object({
  carSlug: z.string().trim().max(120).optional().default(''),
  field: z.string().trim().min(2).max(80),
  proposedValue: z.string().trim().min(1).max(300),
  sourceUrl: z
    .string()
    .trim()
    .url('Source URL must be a valid http(s) URL')
    .refine((u) => /^https?:\/\//i.test(u), 'Source URL must start with http:// or https://'),
  sourceTitle: z.string().trim().max(160).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

router.get('/', validate({ query: listQuerySchema }), listCorrections);
router.post('/', writeLimiter, validate({ body: createBodySchema }), createCorrection);

export default router;
