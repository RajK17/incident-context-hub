import { z } from 'zod';
import { INCIDENT_STATUSES, SEVERITIES } from '../models/constants.js';
import { objectId, pagination } from './common.js';

export const listIncidentsQuery = z.object({
  ...pagination,
  status: z.enum(INCIDENT_STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  serviceId: objectId.optional(),
  q: z.string().max(100).optional(),
  sort: z
    .enum(['-lastAlertAt', 'lastAlertAt', '-severityRank', '-createdAt'])
    .default('-lastAlertAt'),
});

export const noteBody = z.object({ message: z.string().trim().min(1).max(2000) });

export const contextQuery = z.object({
  format: z.enum(['json', 'markdown']).default('json'),
  budget: z.coerce.number().int().min(100).max(20000).optional(),
});
