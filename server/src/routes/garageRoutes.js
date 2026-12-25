import { Router } from 'express';
import { z } from 'zod';
import {
  getMyGarage,
  addGarageItem,
  updateGarageItem,
  deleteGarageItem,
  getPublicGarage,
} from '../controllers/garageController.js';
import { GARAGE_STATUSES } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimit.js';

const router = Router();

const statusEnum = z.enum(GARAGE_STATUSES);

const createGarageItemSchema = z.object({
  carSlug: z.string().trim().min(1, 'Vehicle slug is required').max(180),
  status: statusEnum.optional(),
  nickname: z.string().trim().max(80).optional(),
  ownershipYears: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const updateGarageItemSchema = z
  .object({
    status: statusEnum.optional(),
    nickname: z.string().trim().max(80).optional(),
    ownershipYears: z.string().trim().max(30).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const itemIdParams = z.object({
  itemId: z.string().trim().min(1),
});

const publicUsernameParams = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_-]+$/),
});

router.get('/public/:username', validate({ params: publicUsernameParams }), getPublicGarage);

router.get('/', requireAuth, getMyGarage);
router.post('/', requireAuth, writeLimiter, validate({ body: createGarageItemSchema }), addGarageItem);
router.patch(
  '/:itemId',
  requireAuth,
  writeLimiter,
  validate({ params: itemIdParams, body: updateGarageItemSchema }),
  updateGarageItem
);
router.delete('/:itemId', requireAuth, writeLimiter, validate({ params: itemIdParams }), deleteGarageItem);

export default router;
