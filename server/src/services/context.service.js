import { env } from '../config/env.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { tokenEstimate } from '../utils/tokenEstimate.js';
import { gatherCandidates } from './context.candidates.js';
import { renderMarkdown, selectWithinBudget } from './context.scoring.js';

/**
 * Builds the context bundle. rawTokenEstimate is the cost of pasting the underlying records
 * as JSON, which is what the bundle is meant to replace.
 */
export async function buildContext(incidentId, { format, budget }, now = new Date()) {
  const incident = await Incident.findById(incidentId).lean();
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

  const limit = budget ?? env.CONTEXT_TOKEN_BUDGET;
  const { candidates, sources } = await gatherCandidates(incident);
  const bundle = selectWithinBudget(candidates, limit, now);
  const rawTokenEstimate = tokenEstimate(JSON.stringify(sources));
  const saved = 1 - bundle.tokenEstimate / rawTokenEstimate;

  const result = {
    incidentId,
    budget: limit,
    ...bundle,
    rawTokenEstimate,
    reductionPercent: Math.max(0, Math.round(saved * 100)),
  };
  if (format === 'markdown') result.markdown = renderMarkdown(bundle.items);
  return result;
}
