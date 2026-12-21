import { Alert } from '../models/Alert.js';
import { Incident } from '../models/Incident.js';
import { TimelineEvent } from '../models/TimelineEvent.js';
// Registers the model that populate() refers to; nothing is used by name.
import '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { recordEvent } from './timeline.service.js';

/** The only place that says which status changes are legal. */
export const TRANSITIONS = {
  open: ['acknowledged', 'resolved'],
  acknowledged: ['resolved'],
  resolved: [],
};

export const canTransition = (from, to) => TRANSITIONS[from]?.includes(to) ?? false;

const changesFor = {
  acknowledged: (userId, now) => ({
    acknowledgedAt: now,
    acknowledgedBy: userId,
    nextEscalationAt: null,
  }),
  resolved: (userId, now) => ({
    resolvedAt: now,
    resolvedBy: userId,
    isActive: false,
    nextEscalationAt: null,
  }),
};

async function findIncident(id) {
  const incident = await Incident.findById(id).populate('assigneeUserId', 'name email').lean();
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}

/** Compare-and-set: the update applies only if the status is still the one that was read. */
export async function transitionIncident(id, to, userId) {
  const { status: from } = await findIncident(id);
  const conflict = new AppError(409, 'INVALID_TRANSITION', `Cannot change ${from} to ${to}`);
  if (!canTransition(from, to)) throw conflict;

  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: from },
    { status: to, ...changesFor[to](userId, new Date()) },
    { new: true },
  ).lean();
  if (!updated) throw conflict;

  await recordEvent({ incidentId: id, type: to, userId, message: `Incident ${to}` });
  return updated;
}

/** Adds a responder's note to the timeline. */
export async function addNote(id, userId, message) {
  await findIncident(id);
  return recordEvent({ incidentId: id, type: 'note_added', userId, message });
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Returns one page of incidents plus the total for pagination. */
export async function listIncidents({ page, limit, sort, q, ...filters }) {
  const filter = { ...filters };
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total } };
}

/** Returns an incident with its latest alerts and full timeline. */
export async function getIncident(id) {
  const incident = await findIncident(id);
  const [alerts, timeline] = await Promise.all([
    Alert.find({ incidentId: id }).sort({ receivedAt: -1 }).limit(100).select('-rawPayload').lean(),
    TimelineEvent.find({ incidentId: id }).sort({ at: 1 }).populate('actorId', 'name').lean(),
  ]);
  return { ...incident, alerts, timeline };
}
