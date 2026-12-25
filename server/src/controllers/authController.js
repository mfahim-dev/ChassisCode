import { User } from '../models/index.js';
import { hashPassword, verifyPassword, signToken } from '../utils/authToken.js';
import { AppError } from '../utils/errors.js';

function serializeUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
    displayName: user.displayName || user.username,
    garagePublic: Boolean(user.garagePublic),
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { username, email, password, displayName } = req.validated.body;
    const normalizedUsername = username.toLowerCase();
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    }).lean();

    if (existing) {
      if (existing.username === normalizedUsername) {
        throw new AppError('Username is already taken', 409);
      }
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await hashPassword(password);
    const created = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      displayName: (displayName || '').trim() || normalizedUsername,
      passwordHash,
      garagePublic: false,
    });

    const token = signToken({ sub: String(created._id), username: created.username });
    res.status(201).json({
      token,
      user: serializeUser(created),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.validated.body;
    const normalized = identifier.trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: normalized }, { username: normalized }],
    })
      .select('+passwordHash')
      .lean();

    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = signToken({ sub: String(user._id), username: user.username });
    res.status(200).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.status(200).json({
    user: serializeUser(req.user),
  });
}

export async function updatePrivacy(req, res, next) {
  try {
    const { garagePublic } = req.validated.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { garagePublic } },
      { new: true }
    ).lean();

    if (!updated) {
      throw new AppError('Account not found', 404);
    }

    res.status(200).json({
      user: serializeUser(updated),
    });
  } catch (err) {
    next(err);
  }
}
