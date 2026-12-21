import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function createLimiter({ windowMs, limit, skip }) {
  return rateLimit({
    windowMs,
    limit,
    skip,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests, try again later')),
  });
}

// Tests fire many requests on purpose; the limiter itself is tested through createLimiter.
const skip = () => env.NODE_ENV === 'test';

export const webhookLimiter = createLimiter({ windowMs: 60_000, limit: 120, skip });
export const authLimiter = createLimiter({ windowMs: 15 * 60_000, limit: 20, skip });
