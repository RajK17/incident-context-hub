import { app } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { startEscalationJob } from './jobs/escalation.job.js';

function exitOnFatal(kind) {
  process.on(kind, (err) => {
    logger.fatal({ err }, kind);
    process.exit(1);
  });
}

exitOnFatal('unhandledRejection');
exitOnFatal('uncaughtException');

await connectDb(env.MONGO_URI);
const server = app.listen(env.PORT, () => logger.info(`API listening on port ${env.PORT}`));
const escalationJob = startEscalationJob();

function shutdown() {
  escalationJob.stop();
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
