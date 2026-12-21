import { Router } from 'express';
import * as controller from '../controllers/deploy.controller.js';
import { auth, secretOrAuth } from '../middleware/auth.js';
import { webhookLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { deployBody, listDeploysQuery } from '../validators/deploy.js';

export const deployRouter = Router();

deployRouter.post(
  '/',
  webhookLimiter,
  secretOrAuth,
  validate({ body: deployBody }),
  controller.create,
);
deployRouter.get('/', auth, validate({ query: listDeploysQuery }), controller.list);
