import { createHash } from 'node:crypto';

const GROUPING_LABELS = ['env', 'region'];

export function normalizeAlertName(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Identifies "the same problem". Only service, alert name, env and region take part,
 * so changing pod ids, timestamps or metric values never splits an incident.
 */
export function fingerprint({ serviceName, alertName, labels = {} }) {
  const scope = GROUPING_LABELS.filter((key) => labels[key]).map((key) => `${key}=${labels[key]}`);
  const source = [serviceName.toLowerCase(), normalizeAlertName(alertName), scope.join(',')];
  return createHash('sha256').update(source.join('|')).digest('hex').slice(0, 32);
}
