/** Pure ranking and budgeting: no database access. */
import { tokenEstimate } from '../utils/tokenEstimate.js';
import { minutesBetween } from '../utils/time.js';
import { PROXIMITY, RECENCY_HALF_SCALE_MINUTES, WEIGHTS } from './context.weights.js';

export function scoreItem({ at, depth = 0, severityRank = 0, bonus = 0 }, now) {
  const age = at ? Math.max(0, minutesBetween(at, now)) : null;
  const recency = age === null ? 0 : Math.exp(-age / RECENCY_HALF_SCALE_MINUTES);
  const score =
    WEIGHTS.recency * recency +
    WEIGHTS.proximity * PROXIMITY[depth] +
    WEIGHTS.severity * (severityRank / 4) +
    bonus;
  return Math.round(score * 1000) / 1000;
}

/** Alert text is untrusted; keeping it on one line stops it forging headings in the bundle. */
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

function toBundleItem(candidate, now) {
  const text = oneLine(candidate.text);
  const { type, reason, mandatory = false } = candidate;
  return {
    type,
    text,
    reason,
    mandatory,
    score: scoreItem(candidate, now),
    tokens: tokenEstimate(text),
  };
}

/**
 * Mandatory items always go in, even over budget. The rest are added from the highest score
 * down; one that does not fit is skipped so that smaller ones can still use the space.
 */
export function selectWithinBudget(candidates, budget, now) {
  const items = candidates.map((c) => toBundleItem(c, now));
  const selected = items.filter((item) => item.mandatory);
  let used = selected.reduce((sum, item) => sum + item.tokens, 0);

  const optional = items.filter((item) => !item.mandatory).sort((a, b) => b.score - a.score);
  for (const item of optional) {
    if (used + item.tokens > budget) continue;
    selected.push(item);
    used += item.tokens;
  }
  return { items: selected, tokenEstimate: used, omittedCount: items.length - selected.length };
}

export function renderMarkdown(items) {
  const lines = items.map((item) => `- **${item.type}**: ${item.text} _(${item.reason})_`);
  return ['# Incident context', ...lines].join('\n');
}
