import mongoose from 'mongoose';
import { Deploy } from '../../src/models/Deploy.js';
import { User } from '../../src/models/User.js';
import { buildContext } from '../../src/services/context.service.js';
import { transitionIncident } from '../../src/services/incident.service.js';
import { addMinutes } from '../../src/utils/time.js';
import { createService, postAlert } from '../helpers/data.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

async function scenario() {
  const owner = await User.create({
    name: 'Asha',
    email: 'asha@example.test',
    role: 'responder',
    passwordHash: 'x',
  });
  const db = await createService({ name: 'ledger-db', displayName: 'Ledger DB' });
  const api = await createService({
    ownerUserId: owner._id,
    runbookUrl: 'https://runbooks.example/pay',
    tier: 1,
    dependsOn: [db._id],
  });
  await createService({ name: 'checkout-web', displayName: 'Checkout', dependsOn: [api._id] });
  await Deploy.create({
    serviceId: db._id,
    serviceName: db.name,
    version: '2.0',
    commitSha: 'abc123',
    author: 'dev',
    deployedAt: addMinutes(new Date(), -10),
  });
  const old = (await postAlert({ alertName: 'Old problem' })).body.data.incidentId;
  await transitionIncident(old, 'resolved', new mongoose.Types.ObjectId());
  return (await postAlert()).body.data.incidentId;
}

describe('buildContext', () => {
  it('ranks neighbours, a suspect deploy and history', async () => {
    const id = await scenario();
    const result = await buildContext(id, { format: 'markdown' });
    const types = result.items.map((i) => i.type);

    expect(types.slice(0, 3)).toEqual(['incident', 'owner', 'runbook']);
    expect(types).toEqual(
      expect.arrayContaining(['dependency', 'dependent', 'deploy', 'alert', 'past_incident']),
    );
    expect(result.items.find((i) => i.type === 'deploy').reason).toMatch(/before the first alert/);
    expect(result.markdown).toContain('Asha');
    expect(result.tokenEstimate).toBeLessThan(result.rawTokenEstimate);
    expect(result.omittedCount).toBe(0);
  });

  it('omits optional items on a small budget', async () => {
    const result = await buildContext(await scenario(), { format: 'json', budget: 100 });
    expect(result.omittedCount).toBeGreaterThan(0);
    expect(result.markdown).toBeUndefined();
  });

  it('works for an unmapped incident', async () => {
    const id = (await postAlert({ serviceName: 'mystery' })).body.data.incidentId;
    const result = await buildContext(id, { format: 'json' });
    expect(result.items[1].text).toContain('no owner recorded');
  });

  it('answers 404 for a missing incident', async () => {
    await expect(buildContext(new mongoose.Types.ObjectId(), {})).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('buildContext deploy window', () => {
  it('leaves out deploys made after the incident ended', async () => {
    const service = await createService();
    const id = (await postAlert()).body.data.incidentId;
    await Deploy.create({
      serviceId: service._id,
      serviceName: service.name,
      version: 'later',
      commitSha: 'fff111',
      author: 'dev',
      deployedAt: addMinutes(new Date(), 600),
    });
    const result = await buildContext(id, { format: 'json' });
    expect(result.items.filter((item) => item.type === 'deploy')).toEqual([]);
  });
});
