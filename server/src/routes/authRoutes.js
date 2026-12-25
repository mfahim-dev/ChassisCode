import { Router } from 'express';
import { z } from 'zod';
import { register, login, getMe, updatePrivacy } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, writeLimiter } from '../middleware/rateLimit.js';

const router = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens'),
  email: z.string().trim().email('Valid email address is required').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  displayName: z.string().trim().max(60).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required').max(120),
  password: z.string().min(1, 'Password is required').max(128),
});

const privacySchema = z.object({
  garagePublic: z.boolean(),
});

router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.get('/me', requireAuth, getMe);
router.patch('/me/privacy', requireAuth, writeLimiter, validate({ body: privacySchema }), updatePrivacy);

export default router;
