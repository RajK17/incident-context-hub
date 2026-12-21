import { Router } from 'express';
import { receiveAlert } from '../controllers/webhook.controller.js';
import { webhookLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { webhookAuth } from '../middleware/webhookAuth.js';
import { alertPayload } from '../validators/webhook.js';

export const webhookRouter = Router();

webhookRouter.post(
  '/alerts',
  webhookLimiter,
  webhookAuth,
  validate({ body: alertPayload }),
  receiveAlert,
);
