import { z } from 'zod';
import { DEPLOY_STATUSES } from '../models/constants.js';
import { objectId, pagination } from './common.js';

export const deployBody = z.object({
  serviceName: z.string().trim().toLowerCase().min(1).max(100),
  version: z.string().min(1).max(100),
  commitSha: z.string().regex(/^[a-f0-9]{6,40}$/i, 'must be a git commit hash'),
  author: z.string().min(1).max(100),
  status: z.enum(DEPLOY_STATUSES).optional(),
  deployedAt: z.coerce.date().optional(),
});

export const listDeploysQuery = z.object({ ...pagination, serviceId: objectId.optional() });
