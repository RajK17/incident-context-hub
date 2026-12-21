import { ingestAlert } from '../services/ingest.service.js';

/** 201 new incident, 200 attached or duplicate, 202 accepted for an unknown service. */
function statusFor({ created, unmapped }) {
  if (unmapped) return 202;
  return created ? 201 : 200;
}

export async function receiveAlert(req, res) {
  const { unmapped, ...result } = await ingestAlert(req.validated.body, req.body);
  res.status(statusFor({ created: result.created, unmapped })).json({ data: result });
}
