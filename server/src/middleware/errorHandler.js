import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

/** Translates any thrown value into an AppError with a safe public message. */
function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return new AppError(400, 'VALIDATION_ERROR', 'Invalid request', details);
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return new AppError(400, 'VALIDATION_ERROR', 'Invalid data');
  }
  if (err.code === 11000) return new AppError(409, 'DUPLICATE', 'That record already exists');
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }
  // body-parser errors (bad JSON, too large) carry their own 4xx status
  if (err.type && err.status >= 400 && err.status < 500) {
    return new AppError(err.status, 'BAD_REQUEST', 'Request body could not be read');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const { statusCode, code, message, details } = toAppError(err);
  if (statusCode >= 500) logger.error({ err, requestId: req.id }, 'request failed');
  res.status(statusCode).json({ error: { code, message, details, requestId: req.id } });
}
