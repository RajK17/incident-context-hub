import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { addMinutes } from '../utils/time.js';
import { recordEvent } from './timeline.service.js';

/**
 * Picks who is next after the current assignee in the on-call chain. When the chain is used
 * up the fallback admin takes over and escalation stops (isFinal). Pure, so it is unit tested.
 */
export function pickEscalationTarget(chain, currentId, fallbackAdminId) {
  const ids = chain.map(String);
  const next = ids[ids.indexOf(String(currentId)) + 1];
  if (next) return { assigneeUserId: next, isFinal: false };
  return { assigneeUserId: fallbackAdminId, isFinal: true };
}

async function onCallChain(serviceId) {
  const service = serviceId && (await Service.findById(serviceId).lean());
  const team = service?.teamId && (await Team.findById(service.teamId).lean());
  return team?.oncallUserIds ?? [];
}

/** Escalates one incident, only if nothing changed it since it was read. */
async function escalate(incident, adminId, now) {
  const chain = await onCallChain(incident.serviceId);
  const target = pickEscalationTarget(chain, incident.assigneeUserId, adminId);
  const level = incident.escalationLevel + 1;

  const updated = await Incident.findOneAndUpdate(
    {
      _id: incident._id,
      status: 'open',
      escalationLevel: incident.escalationLevel,
      nextEscalationAt: incident.nextEscalationAt,
    },
    {
      escalationLevel: level,
      assigneeUserId: target.assigneeUserId,
      nextEscalationAt: target.isFinal ? null : addMinutes(now, env.ESCALATION_AFTER_MINUTES),
    },
    { new: true },
  );
  if (!updated) return false;

  await recordEvent({
    incidentId: incident._id,
    type: 'escalated',
    message: `Escalated to level ${level}`,
    meta: { level, assigneeUserId: target.assigneeUserId },
  });
  return true;
}

/** Escalates every overdue open incident. One failure does not stop the rest. */
export async function runEscalationSweep(now = new Date()) {
  const due = await Incident.find({ status: 'open', nextEscalationAt: { $lte: now } })
    .limit(100)
    .lean();
  if (due.length === 0) return 0;

  const admin = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 }).lean();
  let escalated = 0;
  for (const incident of due) {
    try {
      if (await escalate(incident, admin?._id ?? null, now)) escalated += 1;
    } catch (err) {
      logger.error({ err, incidentId: incident._id }, 'escalation failed');
    }
  }
  return escalated;
}
