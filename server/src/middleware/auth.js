import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { webhookAuth } from './webhookAuth.js';

function readUser(req) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Sign in required');
  }
  const { sub, role } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  return { id: sub, role };
}

export function auth(req, _res, next) {
  req.user = readUser(req);
  next();
}

/** Sets req.user when a token is sent; a bad token is still rejected. */
export function optionalAuth(req, _res, next) {
  if (req.get('Authorization')) req.user = readUser(req);
  next();
}

/** For machine-or-person routes: the webhook secret header, otherwise a user token. */
export function secretOrAuth(req, res, next) {
  if (req.get('X-Webhook-Secret')) return webhookAuth(req, res, next);
  return auth(req, res, next);
}
