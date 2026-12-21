import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Alert } from '../models/Alert.js';
import { severityFromRank, severityRank } from '../models/constants.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { fingerprint } from '../utils/fingerprint.js';
import { addMinutes } from '../utils/time.js';
import { recordEvent } from './timeline.service.js';

/** One alert_attached timeline entry per this many alerts, so a burst does not flood history. */
export const ATTACH_EVENT_EVERY = 10;

const isDuplicateOn = (err, field) => err.code === 11000 && Boolean(err.keyPattern?.[field]);

function toAlert(payload, rawPayload, now) {
  return {
    _id: new mongoose.Types.ObjectId(),
    ...payload,
    receivedAt: payload.receivedAt ?? now,
    fingerprint: fingerprint(payload),
    rawPayload: JSON.stringify(rawPayload).slice(0, 4000),
  };
}

/** Saves the alert first so its externalId is claimed. Returns false if already claimed. */
async function claimExternalId(alert) {
  try {
    await Alert.create(alert);
    return true;
  } catch (err) {
    if (isDuplicateOn(err, 'externalId')) return false;
    throw err;
  }
}

function upsertOnce(alert, service, now) {
  return Incident.findOneAndUpdate(
    { fingerprint: alert.fingerprint, isActive: true },
    {
      $setOnInsert: {
        title: `${alert.alertName} on ${alert.serviceName}`,
        serviceId: service?._id ?? null,
        serviceName: alert.serviceName,
        unmapped: !service,
        status: 'open',
        severity: alert.severity,
        assigneeUserId: service?.ownerUserId ?? null,
        nextEscalationAt: addMinutes(now, env.ESCALATION_AFTER_MINUTES),
      },
      $inc: { alertCount: 1 },
      $min: { firstAlertAt: alert.receivedAt },
      $max: { lastAlertAt: alert.receivedAt, severityRank: severityRank(alert.severity) },
    },
    { upsert: true, new: true, includeResultMetadata: true },
  );
}

/**
 * Attaches to the active incident for this fingerprint or creates it, in one atomic operation.
 * Two concurrent upserts can both try to insert; the loser retries once and then attaches.
 */
async function upsertIncident(alert, service, now) {
  let result;
  try {
    result = await upsertOnce(alert, service, now);
  } catch (err) {
    if (!isDuplicateOn(err, 'fingerprint')) throw err;
    result = await upsertOnce(alert, service, now);
  }
  return { incident: result.value, created: !result.lastErrorObject.updatedExisting };
}

/** Writes the severity name for the highest rank seen. Skipped if a higher rank has arrived. */
function syncSeverity({ _id, severityRank: rank }) {
  return Incident.updateOne({ _id, severityRank: rank }, { severity: severityFromRank(rank) });
}

async function recordIngest(incident, created) {
  const incidentId = incident._id;
  if (created) {
    await recordEvent({ incidentId, type: 'incident_created', message: incident.title });
  } else if (incident.alertCount % ATTACH_EVENT_EVERY === 0) {
    const message = `${incident.alertCount} alerts attached`;
    await recordEvent({ incidentId, type: 'alert_attached', message });
  }
}

async function attachAlert(alert, claimed, service, now) {
  const { incident, created } = await upsertIncident(alert, service, now);
  if (claimed) await Alert.updateOne({ _id: alert._id }, { incidentId: incident._id });
  else await Alert.create({ ...alert, incidentId: incident._id });
  await syncSeverity(incident);
  await recordIngest(incident, created);
  return { incident, created };
}

/**
 * Stores one validated alert and groups it into an incident.
 * Limitation: without transactions, a crash after the claim leaves the alert unattached.
 */
export async function ingestAlert(payload, rawPayload, now = new Date()) {
  const alert = toAlert(payload, rawPayload, now);
  const claimed = Boolean(alert.externalId);
  if (claimed && !(await claimExternalId(alert))) return { deduplicated: true };

  const service = await Service.findOne({ name: alert.serviceName }).lean();
  try {
    const { incident, created } = await attachAlert(alert, claimed, service, now);
    return {
      incidentId: incident._id,
      created,
      alertCount: incident.alertCount,
      unmapped: incident.unmapped,
    };
  } catch (err) {
    // Release the claim so the sender's retry is not mistaken for a duplicate.
    if (claimed) await Alert.deleteOne({ _id: alert._id, incidentId: null });
    throw err;
  }
}
