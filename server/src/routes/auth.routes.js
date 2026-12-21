import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { auth, optionalAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { loginBody, registerBody } from '../validators/auth.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter,
  optionalAuth,
  validate({ body: registerBody }),
  controller.register,
);
authRouter.post('/login', authLimiter, validate({ body: loginBody }), controller.login);
authRouter.get('/me', auth, controller.me);
