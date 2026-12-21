import { TimelineEvent } from '../models/TimelineEvent.js';

/** Appends one event to an incident's history. Events with a userId are attributed to that user. */
export function recordEvent({ incidentId, type, message, userId = null, meta = {} }) {
  const actorType = userId ? 'user' : 'system';
  return TimelineEvent.create({ incidentId, type, message, actorType, actorId: userId, meta });
}
