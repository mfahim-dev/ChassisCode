import { User } from '../models/index.js';
import { verifyToken } from '../utils/authToken.js';
import { AppError } from '../utils/errors.js';

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new AppError('Authentication required', 401);
    }

    const payload = verifyToken(token);
    if (!payload?.sub) {
      throw new AppError('Invalid or expired authentication token', 401);
    }

    const user = await User.findById(payload.sub).lean();
    if (!user) {
      throw new AppError('Account not found or no longer active', 401);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
