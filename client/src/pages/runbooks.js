/** Simulated first-response steps for the seeded services. */
export const RUNBOOKS = {
  'postgres-primary': [
    'Check disk usage, connection count and replication lag.',
    'Look for long-running or blocking queries.',
    'If the primary is unhealthy, start the failover procedure.',
  ],
  'redis-cache': [
    'Check memory usage and the eviction rate.',
    'Look for one very large or very busy key.',
    'Scale memory or lower key lifetimes if evictions keep rising.',
  ],
  'fraud-check': [
    'Check error rate and latency of the scoring calls.',
    'Confirm the cache it depends on is healthy.',
    'Roll back the latest deploy if errors started after it.',
  ],
  'ledger-api': [
    'Check database latency and slow queries.',
    'Compare the start time with recent deploys.',
    'Roll back the latest deploy if it lines up.',
  ],
  'payments-api': [
    'Check p99 latency and error rate.',
    'Check ledger-api, fraud-check and redis-cache.',
    'If a deploy happened just before the alerts, roll it back.',
  ],
  'checkout-web': [
    'Check page load errors and failed payment requests.',
    'Confirm payments-api is healthy.',
    'Show a maintenance notice if payments cannot complete.',
  ],
  'notification-worker': [
    'Check queue depth and worker restarts.',
    'Confirm redis-cache is reachable.',
    'Add workers if the queue keeps growing.',
  ],
  'search-api': [
    'Check how far the index is behind.',
    'Check load on postgres-primary.',
    'Restart the indexer and watch the lag fall.',
  ],
};
