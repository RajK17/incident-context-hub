import { checkHealth } from '../services/health.service.js';

export async function getHealth(_req, res) {
  res.json({ data: await checkHealth() });
}
