/** Loads the records around an incident and turns each into a candidate line for the bundle. */
import { Alert } from '../models/Alert.js';
import { severityRank } from '../models/constants.js';
import { Deploy } from '../models/Deploy.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { TimelineEvent } from '../models/TimelineEvent.js';
import '../models/User.js';
import { addMinutes, minutesBetween } from '../utils/time.js';
import { buildGraph, reverseGraph, walk } from './graph.service.js';
import { DEPLOY_LOOKBACK_MINUTES, DEPLOY_SUSPECT_MINUTES, WEIGHTS } from './context.weights.js';

const MAX_DEPTH = 2;

/** Finds dependencies and dependents up to two steps away. */
async function loadNeighbourhood(serviceId) {
  const services = await Service.find().populate('ownerUserId', 'name email').lean();
  const byId = new Map(services.map((s) => [String(s._id), s]));
  const graph = buildGraph(services);
  const resolve = (nodes) => nodes.map((n) => ({ service: byId.get(n.id), depth: n.depth }));
  const neighbours = (g) => resolve(walk(g, serviceId, MAX_DEPTH)).filter((n) => n.service);
  return {
    service: byId.get(String(serviceId)) ?? null,
    dependencies: neighbours(graph),
    dependents: neighbours(reverseGraph(graph)),
  };
}

async function loadSources(incident) {
  const around = await loadNeighbourhood(incident.serviceId);
  const deployServiceIds = around.service
    ? [around.service._id, ...around.dependencies.map((d) => d.service._id)]
    : [];
  const since = addMinutes(incident.firstAlertAt, -DEPLOY_LOOKBACK_MINUTES);

  const [deploys, timeline, alerts, past] = await Promise.all([
    Deploy.find({
      serviceId: { $in: deployServiceIds },
      deployedAt: { $gte: since, $lte: incident.lastAlertAt },
    }).lean(),
    TimelineEvent.find({ incidentId: incident._id }).sort({ at: -1 }).limit(10).lean(),
    Alert.find({ incidentId: incident._id }).sort({ receivedAt: -1 }).limit(1000).lean(),
    incident.serviceId
      ? Incident.find({
          serviceId: incident.serviceId,
          status: 'resolved',
          _id: { $ne: incident._id },
        })
          .sort({ resolvedAt: -1 })
          .limit(3)
          .lean()
      : [],
  ]);
  return { ...around, deploys, timeline, alerts, past };
}

function coreCandidates(incident, service) {
  const owner = service?.ownerUserId;
  const ownerText = owner ? `${owner.name} <${owner.email}>` : 'no owner recorded';
  return [
    {
      type: 'incident',
      text: `${incident.title}: ${incident.severity}, ${incident.status}, ${incident.alertCount} alerts since ${incident.firstAlertAt.toISOString()}`,
      reason: 'the incident itself',
      at: incident.lastAlertAt,
      severityRank: incident.severityRank,
      mandatory: true,
    },
    {
      type: 'owner',
      text: `${ownerText}; tier ${service?.tier ?? 'unknown'}`,
      reason: 'who to contact',
      mandatory: true,
    },
    {
      type: 'runbook',
      text: service?.runbookUrl || 'no runbook recorded',
      reason: 'first steps',
      mandatory: true,
    },
  ];
}

const neighbourCandidates = (list, type, reason) =>
  list.map(({ service, depth }) => ({
    type,
    text: `${service.name} (tier ${service.tier}, ${depth} step${depth > 1 ? 's' : ''} away)`,
    reason,
    depth,
  }));

function deployCandidate(deploy, incident, depthByServiceId) {
  const lead = minutesBetween(deploy.deployedAt, incident.firstAlertAt);
  const suspect = lead >= 0 && lead <= DEPLOY_SUSPECT_MINUTES;
  return {
    type: 'deploy',
    text: `${deploy.serviceName} ${deploy.version} (${deploy.commitSha}, ${deploy.status}) by ${deploy.author} at ${deploy.deployedAt.toISOString()}`,
    reason: suspect ? `deployed ${Math.round(lead)} min before the first alert` : 'recent change',
    at: deploy.deployedAt,
    depth: depthByServiceId.get(String(deploy.serviceId)) ?? 0,
    bonus: suspect ? WEIGHTS.deployBeforeAlert : 0,
  };
}

/** Groups repeated alert messages and keeps the five most frequent. */
function messageCandidates(alerts) {
  const groups = new Map();
  for (const alert of alerts) {
    const key = alert.summary || alert.alertName;
    const group = groups.get(key) ?? { count: 0, at: alert.receivedAt, rank: 0 };
    group.count += 1;
    group.rank = Math.max(group.rank, severityRank(alert.severity));
    groups.set(key, group);
  }
  return [...groups]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([message, group]) => ({
      type: 'alert',
      text: `${message} (x${group.count})`,
      reason: 'frequent alert message',
      at: group.at,
      severityRank: group.rank,
    }));
}

function historyCandidates(timeline, past) {
  const events = timeline.map((event) => ({
    type: 'timeline',
    text: `${event.at.toISOString()} ${event.message}`,
    reason: 'recent activity',
    at: event.at,
  }));
  const incidents = past.map((old) => ({
    type: 'past_incident',
    text: `${old.title} (${old.severity}), resolved ${old.resolvedAt?.toISOString()}`,
    reason: 'earlier incident on this service',
    at: old.resolvedAt,
    severityRank: old.severityRank,
  }));
  return [...events, ...incidents];
}

/** Returns the ranked-bundle candidates and the raw records they were distilled from. */
export async function gatherCandidates(incident) {
  const sources = await loadSources(incident);
  const { service, dependencies, dependents, deploys, timeline, alerts, past } = sources;
  const depths = new Map(dependencies.map((d) => [String(d.service._id), d.depth]));

  const candidates = [
    ...coreCandidates(incident, service),
    ...neighbourCandidates(dependencies, 'dependency', 'this service relies on it'),
    ...neighbourCandidates(dependents, 'dependent', 'may be affected'),
    ...deploys.map((d) => deployCandidate(d, incident, depths)),
    ...messageCandidates(alerts),
    ...historyCandidates(timeline, past),
  ];
  return { candidates, sources: { incident, ...sources } };
}
