import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id');

export const idParams = z.object({ id: objectId });

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

/** Keys starting with "$" or containing "." could be read as MongoDB operators or paths. */
const safeKey = z
  .string()
  .max(100)
  .refine((key) => !key.startsWith('$') && !key.includes('.'), 'unsafe key');

export const labelMap = z
  .record(safeKey, z.string().max(500))
  .refine((labels) => Object.keys(labels).length <= 20, 'at most 20 labels');
