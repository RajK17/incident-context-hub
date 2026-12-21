import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** timingSafeEqual throws on different lengths, so length is checked first. */
function secretMatches(given) {
  const expected = Buffer.from(env.WEBHOOK_SECRET);
  const actual = Buffer.from(given);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function webhookAuth(req, _res, next) {
  if (!secretMatches(req.get('X-Webhook-Secret') ?? '')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or wrong webhook secret');
  }
  next();
}
