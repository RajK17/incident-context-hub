import request from 'supertest';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { Service } from '../../src/models/Service.js';

export const alertBody = (overrides = {}) => ({
  serviceName: 'payments-api',
  alertName: 'High Latency',
  severity: 'medium',
  summary: 'p99 above 2s',
  labels: { env: 'prod' },
  ...overrides,
});

export const postAlert = (overrides) =>
  request(app)
    .post('/api/v1/webhooks/alerts')
    .set('X-Webhook-Secret', env.WEBHOOK_SECRET)
    .send(alertBody(overrides));

export const createService = (overrides = {}) =>
  Service.create({ name: 'payments-api', displayName: 'Payments API', ...overrides });
