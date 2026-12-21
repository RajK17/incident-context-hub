import { Router } from 'express';
import * as controller from '../controllers/service.controller.js';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createServiceBody, listServicesQuery, updateServiceBody } from '../validators/service.js';

export const serviceRouter = Router();
const adminOnly = requireRole('admin');
const byId = validate({ params: idParams });

serviceRouter.use(auth);
serviceRouter.get('/', validate({ query: listServicesQuery }), controller.list);
serviceRouter.post('/', adminOnly, validate({ body: createServiceBody }), controller.create);
serviceRouter.get('/:id', byId, controller.show);
serviceRouter.patch(
  '/:id',
  adminOnly,
  validate({ params: idParams, body: updateServiceBody }),
  controller.update,
);
serviceRouter.get('/:id/impact', byId, controller.impact);
