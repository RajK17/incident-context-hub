/** Development only: empties this app's collections and loads simulated demo data. */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { severityRank } from '../src/models/constants.js';
import { Deploy } from '../src/models/Deploy.js';
import { Incident } from '../src/models/Incident.js';
import { Service } from '../src/models/Service.js';
import { Team } from '../src/models/Team.js';
import { TimelineEvent } from '../src/models/TimelineEvent.js';
import { User } from '../src/models/User.js';
import '../src/models/Alert.js';
import { BCRYPT_COST } from '../src/services/auth.service.js';
import { fingerprint } from '../src/utils/fingerprint.js';
import { addMinutes } from '../src/utils/time.js';

if (env.NODE_ENV === 'production') {
  console.error('Refusing to seed in production.');
  process.exit(1);
}

const password = process.env.SEED_PASSWORD ?? 'Demo-pass-123';
// Shared demo login for visitors. A responder: can work incidents but not edit services.
const visitorPassword = process.env.VISITOR_PASSWORD ?? 'Visitor-pass-2026';
const webUrl = env.CLIENT_ORIGIN.split(',')[0];
const now = new Date();
const minutesAgo = (minutes) => addMinutes(now, -minutes);

async function seedPeople() {
  const [passwordHash, visitorHash] = await Promise.all(
    [password, visitorPassword].map((value) => bcrypt.hash(value, BCRYPT_COST)),
  );
  const person = (name, login, role, hash = passwordHash) => ({
    name,
    role,
    email: `${login}@example.com`,
    passwordHash: hash,
  });
  const [admin, rita, sam] = await User.create([
    person('Priya Nair', 'admin', 'admin'),
    person('Rita Sharma', 'rita', 'responder'),
    person('Sameer Patil', 'sam', 'responder'),
    person('Rajwardhan Kadam', 'rajwardhan', 'admin'),
    // Deliberately in no on-call chain, so escalation never assigns incidents to a visitor.
    person('Guest Visitor', 'visitor', 'responder', visitorHash),
  ]);
  const [payments, platform] = await Team.create([
    { name: 'Payments', oncallUserIds: [rita._id, sam._id] },
    { name: 'Platform', oncallUserIds: [sam._id, rita._id] },
  ]);
  await User.updateOne({ _id: rita._id }, { teamId: payments._id });
  await User.updateOne({ _id: sam._id }, { teamId: platform._id });
  return { admin, rita, sam, payments, platform };
}

/** [name, display name, tier, team, names it depends on]. Dependencies are listed first. */
const SERVICES = [
  ['postgres-primary', 'Postgres', 1, 'platform', []],
  ['redis-cache', 'Redis', 2, 'platform', []],
  ['fraud-check', 'Fraud Check', 2, 'payments', ['redis-cache']],
  ['ledger-api', 'Ledger API', 1, 'payments', ['postgres-primary']],
  ['payments-api', 'Payments API', 1, 'payments', ['ledger-api', 'fraud-check', 'redis-cache']],
  ['checkout-web', 'Checkout Web', 1, 'payments', ['payments-api']],
  ['notification-worker', 'Notifications', 3, 'platform', ['redis-cache']],
  ['search-api', 'Search API', 3, 'platform', ['postgres-primary']],
];

async function seedServices(people) {
  const byName = new Map();
  for (const [name, displayName, tier, teamKey, dependencies] of SERVICES) {
    const owner = teamKey === 'payments' ? people.rita : people.sam;
    const service = await Service.create({
      name,
      displayName,
      tier,
      teamId: people[teamKey]._id,
      ownerUserId: owner._id,
      runbookUrl: `${webUrl}/runbooks/${name}`,
      dependsOn: dependencies.map((dependency) => byName.get(dependency)._id),
    });
    byName.set(name, service);
  }
  return byName;
}

/** [service, version, minutes before now]. The first four are suspects for the demo. */
const DEPLOYS = [
  ['payments-api', 'v2.14.0', 12],
  ['ledger-api', 'v1.9.3', 25],
  ['fraud-check', 'v0.8.1', 45],
  ['redis-cache', 'v7.2.4', 180],
  ['payments-api', 'v2.13.2', 300],
  ['checkout-web', 'v5.0.1', 420],
  ['search-api', 'v3.3.0', 600],
  ['notification-worker', 'v1.2.0', 800],
  ['postgres-primary', 'v16.4', 1200],
  ['ledger-api', 'v1.9.2', 1500],
  ['fraud-check', 'v0.8.0', 2000],
  ['payments-api', 'v2.13.1', 3000],
];

function seedDeploys(services) {
  return Deploy.create(
    DEPLOYS.map(([name, version, ago], index) => ({
      serviceId: services.get(name)._id,
      serviceName: name,
      version,
      commitSha: `a1b2c3${String(index).padStart(2, '0')}`,
      author: index % 2 ? 'sam' : 'rita',
      deployedAt: minutesAgo(ago),
    })),
  );
}

/** [service, alert name, severity, days ago] */
const HISTORY = [
  ['payments-api', 'PaymentsHighLatency', 'high', 3],
  ['payments-api', 'PaymentsErrorRate', 'critical', 9],
  ['payments-api', 'PaymentsQueueBacklog', 'medium', 16],
  ['ledger-api', 'LedgerSlowQueries', 'high', 5],
  ['search-api', 'SearchIndexLag', 'low', 2],
];

/** Older copies of HISTORY, so the incident list has more than one page. */
const OLDER = Array.from({ length: 20 }, (_, i) => {
  const [name, alertName, severity] = HISTORY[i % HISTORY.length];
  return [name, alertName, severity, 20 + i];
});

async function seedHistory(services, people) {
  for (const [name, alertName, severity, days] of [...HISTORY, ...OLDER]) {
    const startedAt = minutesAgo(days * 1440);
    const resolvedAt = addMinutes(startedAt, 35);
    const incident = await Incident.create({
      title: `${alertName} on ${name}`,
      serviceId: services.get(name)._id,
      serviceName: name,
      fingerprint: fingerprint({ serviceName: name, alertName }),
      severity,
      severityRank: severityRank(severity),
      status: 'resolved',
      isActive: false,
      alertCount: 6,
      firstAlertAt: startedAt,
      lastAlertAt: addMinutes(startedAt, 10),
      resolvedAt,
      resolvedBy: people.rita._id,
    });
    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'resolved',
      actorType: 'user',
      actorId: people.rita._id,
      message: 'Incident resolved',
      at: resolvedAt,
    });
  }
}

await connectDb(env.MONGO_URI);
// Through the driver: the timeline model deliberately refuses deletes.
await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
const people = await seedPeople();
const services = await seedServices(people);
await seedDeploys(services);
await seedHistory(services, people);
console.log(
  `Seeded 5 users, 2 teams, ${services.size} services, ${DEPLOYS.length} deploys, ${HISTORY.length + OLDER.length} incidents.`,
);
console.log(`Sign in as admin@example.com or rita@example.com with password ${password}`);
console.log(`Visitor login: visitor@example.com with password ${visitorPassword}`);
await disconnectDb();
