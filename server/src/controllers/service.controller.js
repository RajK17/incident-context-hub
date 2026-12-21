import * as serviceService from '../services/service.service.js';

export async function list(req, res) {
  const { items, meta } = await serviceService.listServices(req.validated.query);
  res.json({ data: items, meta });
}

export async function show(req, res) {
  res.json({ data: await serviceService.getService(req.validated.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await serviceService.createService(req.validated.body) });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await serviceService.updateService(params.id, body) });
}

export async function impact(req, res) {
  res.json({ data: await serviceService.getImpact(req.validated.params.id) });
}
