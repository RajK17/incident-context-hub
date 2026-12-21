import mongoose from 'mongoose';
import { Incident } from '../../src/models/Incident.js';
import { TimelineEvent } from '../../src/models/TimelineEvent.js';
import { transitionIncident } from '../../src/services/incident.service.js';
import { createService, postAlert } from '../helpers/data.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const userId = new mongoose.Types.ObjectId();

beforeAll(startDb);
beforeEach(async () => {
  await createService();
});
afterEach(clearDb);
afterAll(stopDb);

const newIncidentId = async () => (await postAlert()).body.data.incidentId;

describe('transitionIncident', () => {
  it('acknowledges then resolves, clearing escalation', async () => {
    const id = await newIncidentId();
    await transitionIncident(id, 'acknowledged', userId);
    await transitionIncident(id, 'resolved', userId);
    const incident = await Incident.findById(id).lean();
    expect(incident).toMatchObject({ status: 'resolved', isActive: false, nextEscalationAt: null });
    expect(await TimelineEvent.countDocuments({ incidentId: id, actorType: 'user' })).toBe(2);
  });

  it('refuses illegal changes with 409', async () => {
    const id = await newIncidentId();
    await transitionIncident(id, 'resolved', userId);
    await expect(transitionIncident(id, 'acknowledged', userId)).rejects.toMatchObject({
      statusCode: 409,
      code: 'INVALID_TRANSITION',
    });
  });

  it('lets only one of two concurrent resolves win', async () => {
    const id = await newIncidentId();
    const results = await Promise.allSettled([
      transitionIncident(id, 'resolved', userId),
      transitionIncident(id, 'resolved', userId),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((r) => r.status === 'rejected').reason.statusCode).toBe(409);
    expect(await TimelineEvent.countDocuments({ type: 'resolved' })).toBe(1);
  });

  it('stays consistent when acknowledge and resolve race', async () => {
    const id = await newIncidentId();
    const results = await Promise.allSettled([
      transitionIncident(id, 'acknowledged', userId),
      transitionIncident(id, 'resolved', userId),
    ]);
    const won = results.filter((r) => r.status === 'fulfilled');
    expect(won.length).toBeGreaterThanOrEqual(1);
    for (const lost of results.filter((r) => r.status === 'rejected')) {
      expect(lost.reason.code).toBe('INVALID_TRANSITION');
    }
    // every winner, and only winners, left a history entry
    expect(await TimelineEvent.countDocuments({ actorType: 'user' })).toBe(won.length);
  });

  it('opens a new incident for an alert after resolve', async () => {
    const id = await newIncidentId();
    await transitionIncident(id, 'resolved', userId);
    const res = await postAlert();
    expect(res.status).toBe(201);
    expect(res.body.data.incidentId).not.toBe(id);
    expect(await Incident.countDocuments()).toBe(2);
  });
});
