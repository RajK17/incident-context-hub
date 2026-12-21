import dotenv from 'dotenv';
import { z } from 'zod';

if (process.env.NODE_ENV !== 'test') dotenv.config({ quiet: true });

const positiveInt = z.coerce.number().int().positive();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: positiveInt.default(4000),
  MONGO_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  WEBHOOK_SECRET: z.string().min(16),
  ESCALATION_AFTER_MINUTES: positiveInt.default(15),
  ESCALATION_SWEEP_SECONDS: positiveInt.max(59).default(30),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  CONTEXT_TOKEN_BUDGET: positiveInt.default(1500),
});

/**
 * Validates environment variables. The error names bad keys but never prints values.
 */
export function loadEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment. ${problems.join('; ')}`);
  }
  return result.data;
}

export const env = loadEnv(process.env);
