import { buildContext } from '../services/context.service.js';
import * as incidentService from '../services/incident.service.js';

export async function list(req, res) {
  const { items, meta } = await incidentService.listIncidents(req.validated.query);
  res.json({ data: items, meta });
}

export async function show(req, res) {
  res.json({ data: await incidentService.getIncident(req.validated.params.id) });
}

export const transitionTo = (status) => async (req, res) => {
  const { id } = req.validated.params;
  res.json({ data: await incidentService.transitionIncident(id, status, req.user.id) });
};

export async function addNote(req, res) {
  const { params, body } = req.validated;
  const event = await incidentService.addNote(params.id, req.user.id, body.message);
  res.status(201).json({ data: event });
}

export async function context(req, res) {
  const { params, query } = req.validated;
  res.json({ data: await buildContext(params.id, query) });
}
