/**
 * Sends a burst of fake Alertmanager-style alerts to the running API.
 * Usage: node scripts/simulate.js --scenario=payments-latency [--duration=120]
 */
import { parseArgs } from 'node:util';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const { values } = parseArgs({
  options: {
    scenario: { type: 'string', default: 'payments-latency' },
    duration: { type: 'string', default: '120' },
  },
});
const API = `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1`;
const runId = Date.now();

const alert = (service, alertname, severity, summary, index) => ({
  labels: {
    service,
    alertname,
    severity,
    env: 'prod',
    region: 'ap-south-1',
    pod: `pod-${index % 6}`,
  },
  annotations: { summary },
  fingerprint: `sim-${runId}-${index}`,
});

const SUMMARIES = [
  'p99 latency above 2s',
  'p95 latency above 1s',
  'upstream ledger calls timing out',
];

function paymentsLatency() {
  const main = Array.from({ length: 40 }, (_, i) =>
    alert('payments-api', 'PaymentsHighLatency', i < 25 ? 'high' : 'critical', SUMMARIES[i % 3], i),
  );
  const unrelated = [
    ['search-api', 'SearchIndexLag', 'low', 'index is 5 minutes behind'],
    ['notification-worker', 'WorkerQueueDepth', 'medium', 'queue depth above 1000'],
    ['postgres-primary', 'DiskUsageHigh', 'medium', 'disk 85% full'],
    ['redis-cache', 'CacheEvictions', 'low', 'evictions rising'],
    ['search-api', 'SearchIndexLag', 'low', 'index is 7 minutes behind'],
  ].map((fields, i) => alert(...fields, 100 + i));
  // Mix the unrelated ones in, and finish with a redelivery of the first alert.
  const all = [...main];
  unrelated.forEach((item, i) => all.splice(5 + i * 8, 0, item));
  return [...all, main[0]];
}

/** Maps the Alertmanager shape to this API's webhook schema. */
const toWebhook = ({ labels, annotations, fingerprint }) => ({
  serviceName: labels.service,
  alertName: labels.alertname,
  severity: labels.severity,
  summary: annotations.summary,
  externalId: fingerprint,
  labels: { env: labels.env, region: labels.region, pod: labels.pod },
});

async function call(path, { body, headers = {} } = {}) {
  const response = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(`${path} ${response.status}: ${json.error.message}`);
  return json.data;
}

async function send(alerts, seconds) {
  const gapMs = (seconds * 1000) / alerts.length;
  const incidents = new Set();
  let duplicates = 0;
  for (const source of alerts) {
    const result = await call('/webhooks/alerts', {
      body: toWebhook(source),
      headers: { 'X-Webhook-Secret': process.env.WEBHOOK_SECRET },
    });
    if (result.deduplicated) duplicates += 1;
    else incidents.add(result.incidentId);
    await new Promise((resolve) => setTimeout(resolve, gapMs));
  }
  return { incidents, duplicates };
}

/** Signs in as the seeded admin to read back the context bundle for the main incident. */
async function reportContext(incidentIds) {
  const { token } = await call('/auth/login', {
    body: { email: 'admin@example.com', password: process.env.SEED_PASSWORD ?? 'Demo-pass-123' },
  });
  const headers = { Authorization: `Bearer ${token}` };
  for (const id of incidentIds) {
    const incident = await call(`/incidents/${id}`, { headers });
    if (incident.serviceName !== 'payments-api') continue;
    const context = await call(`/incidents/${id}/context`, { headers });
    console.log(
      `Context for "${incident.title}": ${context.tokenEstimate} tokens instead of about ` +
        `${context.rawTokenEstimate} (${context.reductionPercent}% smaller)`,
    );
  }
}

if (values.scenario !== 'payments-latency') {
  console.error(`Unknown scenario "${values.scenario}". Available: payments-latency`);
  process.exit(1);
}
const alerts = paymentsLatency();
console.log(`Sending ${alerts.length} alerts over ${values.duration}s to ${API}`);
const { incidents, duplicates } = await send(alerts, Number(values.duration));
console.log(
  `${alerts.length} alerts sent, ${duplicates} duplicate ignored, ${incidents.size} incidents`,
);
await reportContext(incidents);
