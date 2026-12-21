import { z } from 'zod';
import { SEVERITIES } from '../models/constants.js';
import { labelMap } from './common.js';

export const alertPayload = z.object({
  serviceName: z.string().trim().toLowerCase().min(1).max(100),
  alertName: z.string().trim().min(1).max(200),
  severity: z.enum(SEVERITIES),
  summary: z.string().max(1000).default(''),
  externalId: z.string().min(1).max(200).optional(),
  labels: labelMap.default({}),
  receivedAt: z.coerce.date().optional(),
});
