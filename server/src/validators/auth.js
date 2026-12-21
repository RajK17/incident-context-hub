import { z } from 'zod';
import { ROLES } from '../models/constants.js';
import { objectId } from './common.js';

// bcrypt only reads the first 72 bytes of a password.
const password = z.string().min(8).max(72);

export const registerBody = z.object({
  email: z.email().max(200),
  password,
  name: z.string().trim().min(1).max(100),
  role: z.enum(ROLES).default('responder'),
  teamId: objectId.optional(),
});

export const loginBody = z.object({ email: z.string().max(200), password: z.string().max(72) });
