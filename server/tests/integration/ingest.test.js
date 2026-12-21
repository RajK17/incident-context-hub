import { jest } from '@jest/globals';
import request from 'supertest';
import { app } from '../../src/app.js';
import { Alert } from '../../src/models/Alert.js';
import { Incident } from '../../src/models/Incident.js';
import { TimelineEvent } from '../../src/models/TimelineEvent.js';
import { createLimiter } from '../../src/middleware/rateLimiters.js';
import { alertBody, createService, postAlert } from '../helpers/data.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
beforeEach(async () => {
  await createService();
});
afterEach(clearDb);
afterAll(stopDb);

describe('POST /webhooks/alerts', () => {
  it.each([undefined, 'wrong', 'x'.repeat(25)])('rejects secret %s with 401', async (secret) => {
    const req = request(app).post('/api/v1/webhooks/alerts');
    if (secret) req.set('X-Webhook-Secret', secret);
    const res = await req.send(alertBody());
    expect(res.status).toBe(401);
    expect(await Alert.countDocuments()).toBe(0);
  });

  it.each([
    ['a missing alert name', { alertName: '' }],
    ['an unknown severity', { severity: 'urgent' }],
    ['an operator label key', { labels: { $where: '1' } }],
    ['a dotted label key', { labels: { 'a.b': '1' } }],
  ])('rejects %s with 400', async (_name, overrides) => {
    const res = await postAlert(overrides);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('creates an incident, then attaches and raises severity by rank', async () => {
    const first = await postAlert({ severity: 'medium' });
    const second = await postAlert({ severity: 'critical' });
    const third = await postAlert({ severity: 'low' });

    expect([first.status, second.status, third.status]).toEqual([201, 200, 200]);
    expect(third.body.data).toMatchObject({ created: false, alertCount: 3 });
    const incident = await Incident.findOne().lean();
    expect(incident).toMatchObject({ severity: 'critical', severityRank: 4, alertCount: 3 });
    expect(incident.nextEscalationAt).toBeInstanceOf(Date);
    expect(await Alert.countDocuments({ incidentId: incident._id })).toBe(3);
    expect(await TimelineEvent.countDocuments({ type: 'incident_created' })).toBe(1);
  });

  it('accepts an unknown service with 202 and marks it unmapped', async () => {
    const res = await postAlert({ serviceName: 'mystery' });
    expect(res.status).toBe(202);
    expect(await Incident.findOne().lean()).toMatchObject({ unmapped: true, serviceId: null });
  });

  it('groups 25 parallel identical alerts into one incident', async () => {
    const responses = await Promise.all(Array.from({ length: 25 }, () => postAlert()));
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await Incident.countDocuments()).toBe(1);
    expect((await Incident.findOne().lean()).alertCount).toBe(25);
    expect(await Alert.countDocuments()).toBe(25);
    expect(await TimelineEvent.countDocuments({ type: 'alert_attached' })).toBe(2);
  });

  it('counts a repeated externalId once, even in parallel', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => postAlert({ externalId: 'ext-1' })),
    );
    expect(responses.filter((r) => r.body.data.deduplicated)).toHaveLength(4);
    expect(await Alert.countDocuments()).toBe(1);
    expect((await Incident.findOne().lean()).alertCount).toBe(1);
  });

  it('releases the externalId claim if attaching fails, so a retry works', async () => {
    const spy = jest.spyOn(Incident, 'findOneAndUpdate').mockRejectedValueOnce(new Error('boom'));
    const failed = await postAlert({ externalId: 'ext-2' });
    spy.mockRestore();
    const retried = await postAlert({ externalId: 'ext-2' });
    expect([failed.status, retried.status]).toEqual([500, 201]);
    expect(await Alert.countDocuments()).toBe(1);
  });
});

describe('createLimiter', () => {
  it('answers 429 after the limit', async () => {
    const { default: express } = await import('express');
    const { errorHandler } = await import('../../src/middleware/errorHandler.js');
    const limited = express();
    limited.get('/', createLimiter({ windowMs: 1000, limit: 1 }), (_req, res) => res.end());
    limited.use(errorHandler);
    await request(limited).get('/');
    const res = await request(limited).get('/');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
