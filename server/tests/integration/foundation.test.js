import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../../src/app.js';
import { Alert } from '../../src/models/Alert.js';
import { Deploy } from '../../src/models/Deploy.js';
import { Incident } from '../../src/models/Incident.js';
import { TimelineEvent } from '../../src/models/TimelineEvent.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

const incident = (overrides) => ({
  title: 'High latency',
  serviceName: 'payments-api',
  fingerprint: 'abc',
  severity: 'high',
  severityRank: 3,
  ...overrides,
});

describe('foundation', () => {
  it('reports health with a database ping', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: 'ok', db: 'up' });
  });

  it('answers 500 when the database ping fails', async () => {
    const spy = jest.spyOn(mongoose.connection.db, 'admin').mockImplementation(() => {
      throw new Error('down');
    });
    const res = await request(app).get('/api/v1/health');
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('DB_UNAVAILABLE');
  });

  it('returns a JSON 404 with a request id', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_FOUND', requestId: expect.any(String) });
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });

  it('allows one active incident per fingerprint, but any number of resolved ones', async () => {
    await Incident.create(incident({ isActive: false }));
    await Incident.create(incident({ isActive: false }));
    await Incident.create(incident());
    await expect(Incident.create(incident())).rejects.toMatchObject({ code: 11000 });
  });

  it('keeps externalId unique only when present', async () => {
    const alert = (extra) => ({
      serviceName: 's',
      alertName: 'a',
      severity: 'low',
      fingerprint: 'f',
      receivedAt: new Date(),
      ...extra,
    });
    await Alert.create(alert());
    await Alert.create(alert());
    await Alert.create(alert({ externalId: 'x1' }));
    await expect(Alert.create(alert({ externalId: 'x1' }))).rejects.toMatchObject({ code: 11000 });
  });

  it('keeps one deploy per service and commit', async () => {
    const deploy = {
      serviceId: new mongoose.Types.ObjectId(),
      serviceName: 'payments-api',
      version: '1',
      commitSha: 'abc123',
      author: 'dev',
      deployedAt: new Date(),
    };
    await Deploy.create(deploy);
    await expect(Deploy.create(deploy)).rejects.toMatchObject({ code: 11000 });
  });

  it('refuses to change timeline events', async () => {
    const event = await TimelineEvent.create({
      incidentId: new mongoose.Types.ObjectId(),
      type: 'note_added',
      actorType: 'system',
      message: 'first',
    });
    await expect(TimelineEvent.updateOne({ _id: event._id }, { message: 'x' })).rejects.toThrow(
      'append-only',
    );
    event.message = 'changed';
    await expect(event.save()).rejects.toThrow('append-only');
  });
});
