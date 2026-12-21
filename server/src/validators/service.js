import { z } from 'zod';
import { objectId, pagination } from './common.js';

// http(s) only: the URL is rendered as a link, so "javascript:" must never be stored.
const runbookUrl = z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(500)]);

// No Zod defaults here, so a PATCH changes only the fields that were sent.
const editable = {
  displayName: z.string().trim().min(1).max(100),
  teamId: objectId.nullable(),
  ownerUserId: objectId.nullable(),
  runbookUrl,
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  dependsOn: z.array(objectId).max(50),
  environment: z.string().trim().min(1).max(50),
  tags: z.array(z.string().max(50)).max(20),
};

export const createServiceBody = z
  .object(editable)
  .partial()
  .extend({
    name: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{1,100}$/, 'letters, digits and hyphens only'),
    displayName: editable.displayName,
  });

export const updateServiceBody = z.object(editable).partial();

export const listServicesQuery = z.object({
  ...pagination,
  limit: z.coerce.number().int().min(1).max(100).default(100),
});
