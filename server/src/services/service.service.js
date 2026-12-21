import { Service } from '../models/Service.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { buildGraph, createsCycle, reverseGraph, walk } from './graph.service.js';

const withNames = (query) =>
  query
    .populate('ownerUserId', 'name email')
    .populate('teamId', 'name')
    .populate('dependsOn', 'name displayName tier');

async function assertReferencesExist({ ownerUserId, teamId, dependsOn = [] }) {
  const [owner, team, found] = await Promise.all([
    ownerUserId ? User.exists({ _id: ownerUserId }) : true,
    teamId ? Team.exists({ _id: teamId }) : true,
    Service.countDocuments({ _id: { $in: dependsOn } }),
  ]);
  if (!owner || !team || found !== new Set(dependsOn).size) {
    throw new AppError(400, 'UNKNOWN_REFERENCE', 'Owner, team or dependency does not exist');
  }
}

/** Returns one service with owner, team and dependency names. */
export async function getService(id) {
  const service = await withNames(Service.findById(id)).lean();
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');
  return service;
}

/** Returns one page of services sorted by name. */
export async function listServices({ page, limit }) {
  const [items, total] = await Promise.all([
    withNames(Service.find())
      .sort('name')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Service.countDocuments(),
  ]);
  return { items, meta: { page, limit, total } };
}

export async function createService(data) {
  await assertReferencesExist(data);
  const { _id } = await Service.create(data);
  return getService(_id);
}

/**
 * Updates a service, refusing dependency cycles. Limitation: the check and the write are
 * separate, so two simultaneous edits could still form a cycle (walks stay safe).
 */
export async function updateService(id, changes) {
  await getService(id);
  await assertReferencesExist(changes);
  if (changes.dependsOn) {
    const graph = buildGraph(await Service.find().select('dependsOn').lean());
    if (createsCycle(graph, id, changes.dependsOn)) {
      throw new AppError(400, 'DEPENDENCY_CYCLE', 'That would create a dependency cycle');
    }
  }
  await Service.updateOne({ _id: id }, changes, { runValidators: true });
  return getService(id);
}

/** Blast radius: every service that directly or indirectly depends on this one. */
export async function getImpact(id) {
  await getService(id);
  const services = await Service.find().select('name displayName tier dependsOn').lean();
  const byId = new Map(services.map((s) => [String(s._id), s]));
  return walk(reverseGraph(buildGraph(services)), id).map(({ id: dependentId, depth }) => {
    const { name, displayName, tier } = byId.get(dependentId);
    return { id: dependentId, name, displayName, tier, depth };
  });
}
