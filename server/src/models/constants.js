/** Ordered from least to most severe; the rank is the position plus one. */
export const SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const ROLES = ['admin', 'responder'];
export const INCIDENT_STATUSES = ['open', 'acknowledged', 'resolved'];
export const DEPLOY_STATUSES = ['success', 'failed', 'rolled_back'];
export const TIMELINE_TYPES = [
  'incident_created',
  'alert_attached',
  'acknowledged',
  'escalated',
  'resolved',
  'note_added',
];

export const severityRank = (severity) => SEVERITIES.indexOf(severity) + 1;
export const severityFromRank = (rank) => SEVERITIES[rank - 1];
