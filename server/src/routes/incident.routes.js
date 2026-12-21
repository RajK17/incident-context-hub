import { Router } from 'express';
import * as controller from '../controllers/incident.controller.js';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { contextQuery, listIncidentsQuery, noteBody } from '../validators/incident.js';

export const incidentRouter = Router();
const canRespond = requireRole('admin', 'responder');
const byId = validate({ params: idParams });

incidentRouter.use(auth);
incidentRouter.get('/', validate({ query: listIncidentsQuery }), controller.list);
incidentRouter.get('/:id', byId, controller.show);
incidentRouter.get(
  '/:id/context',
  validate({ params: idParams, query: contextQuery }),
  controller.context,
);
incidentRouter.post('/:id/acknowledge', canRespond, byId, controller.transitionTo('acknowledged'));
incidentRouter.post('/:id/resolve', canRespond, byId, controller.transitionTo('resolved'));
incidentRouter.post(
  '/:id/notes',
  canRespond,
  validate({ params: idParams, body: noteBody }),
  controller.addNote,
);
