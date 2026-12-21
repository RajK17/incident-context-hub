import { Deploy } from '../models/Deploy.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';

/** Records a deploy of a known service. A repeated service and commit is a 409. */
export async function createDeploy(data) {
  const service = await Service.findOne({ name: data.serviceName }).lean();
  if (!service) throw new AppError(400, 'UNKNOWN_SERVICE', 'No service has that name');
  return Deploy.create({ deployedAt: new Date(), ...data, serviceId: service._id });
}

/** Returns one page of deploys, newest first. */
export async function listDeploys({ page, limit, serviceId }) {
  const filter = serviceId ? { serviceId } : {};
  const [items, total] = await Promise.all([
    Deploy.find(filter)
      .sort('-deployedAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Deploy.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total } };
}
