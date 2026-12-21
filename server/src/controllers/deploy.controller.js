import * as deployService from '../services/deploy.service.js';

export async function create(req, res) {
  res.status(201).json({ data: await deployService.createDeploy(req.validated.body) });
}

export async function list(req, res) {
  const { items, meta } = await deployService.listDeploys(req.validated.query);
  res.json({ data: items, meta });
}
