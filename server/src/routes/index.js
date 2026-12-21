import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import { authRouter } from './auth.routes.js';
import { deployRouter } from './deploy.routes.js';
import { incidentRouter } from './incident.routes.js';
import { serviceRouter } from './service.routes.js';
import { webhookRouter } from './webhook.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', getHealth);
apiRouter.use('/auth', authRouter);
apiRouter.use('/webhooks', webhookRouter);
apiRouter.use('/incidents', incidentRouter);
apiRouter.use('/services', serviceRouter);
apiRouter.use('/deploys', deployRouter);
