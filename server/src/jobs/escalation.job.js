import cron from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { runEscalationSweep } from '../services/escalation.service.js';

/** Wraps a sweep so a slow run is never overlapped and a failure never goes unhandled. */
export function createSweepRunner(sweep) {
  let isRunning = false;
  return async function run() {
    if (isRunning) return;
    isRunning = true;
    try {
      await sweep();
    } catch (err) {
      logger.error({ err }, 'escalation sweep failed');
    } finally {
      isRunning = false;
    }
  };
}

export function startEscalationJob() {
  const expression = `*/${env.ESCALATION_SWEEP_SECONDS} * * * * *`;
  return cron.schedule(expression, createSweepRunner(runEscalationSweep));
}
