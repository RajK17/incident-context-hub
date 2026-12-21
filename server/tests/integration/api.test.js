import request from 'supertest';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { postAlert } from '../helpers/data.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

const api = (method, path, token) => {
  const req = request(app)[method](`/api/v1${path}`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

const password = 'correct-horse-9';
const account = (name, extra) => ({ name, email: `${name}@example.test`, password, ...extra });
const login = async (name) =>
  (await api('post', '/auth/login').send({ email: `${name}@example.test`, password })).body.data
    .token;

async function users() {
  await api('post', '/auth/register').send(account('root'));
  const admin = await login('root');
  await api('post', '/auth/register', admin).send(account('rita'));
  return { admin, responder: await login('rita') };
}

describe('auth', () => {
  it('makes the first account admin, then requires an admin', async () => {
    const first = await api('post', '/auth/register').send(account('root', { role: 'responder' }));
    expect(first.body.data.role).toBe('admin');
    expect(first.body.data.passwordHash).toBeUndefined();
    expect((await api('post', '/auth/register').send(account('b'))).status).toBe(401);
  });

  it('forbids a responder from registering and hides which login field was wrong', async () => {
    const { responder } = await users();
    expect((await api('post', '/auth/register', responder).send(account('c'))).status).toBe(403);
    const wrongPassword = await api('post', '/auth/login').send({
      email: 'root@example.test',
      password: 'nope-nope',
    });
    const unknown = await api('post', '/auth/login').send({
      email: 'x@example.test',
      password: 'nope-nope',
    });
    expect([wrongPassword.status, unknown.status]).toEqual([401, 401]);
    expect(wrongPassword.body.error.message).toBe(unknown.body.error.message);
  });

  it('returns the profile, and 401 for missing or forged tokens', async () => {
    const { responder } = await users();
    expect((await api('get', '/auth/me', responder)).body.data.role).toBe('responder');
    expect((await api('get', '/incidents')).status).toBe(401);
    expect((await api('get', '/incidents', 'not-a-token')).status).toBe(401);
  });
});

describe('services and deploys', () => {
  const make = (token, name, extra) =>
    api('post', '/services', token).send({ name, displayName: name, ...extra });

  it('lets only admins write, rejects cycles and reports impact', async () => {
    const { admin, responder } = await users();
    expect((await make(responder, 'db')).status).toBe(403);
    const db = (await make(admin, 'db')).body.data;
    const web = (await make(admin, 'web', { dependsOn: [db._id] })).body.data;

    const cycle = await api('patch', `/services/${db._id}`, admin).send({ dependsOn: [web._id] });
    expect(cycle.body.error.code).toBe('DEPENDENCY_CYCLE');
    const patched = await api('patch', `/services/${web._id}`, admin).send({ tier: 1 });
    expect(patched.body.data.dependsOn).toHaveLength(1);

    const impact = await api('get', `/services/${db._id}/impact`, responder);
    expect(impact.body.data).toEqual([expect.objectContaining({ name: 'web', depth: 1 })]);
    expect((await api('get', '/services', responder)).body.meta.total).toBe(2);
  });

  it('rejects script URLs and unknown references', async () => {
    const { admin } = await users();
    expect((await make(admin, 'a', { runbookUrl: 'javascript:alert(1)' })).status).toBe(400);
    const res = await make(admin, 'a', { dependsOn: ['0'.repeat(24)] });
    expect(res.body.error.code).toBe('UNKNOWN_REFERENCE');
    expect((await api('get', `/services/${'0'.repeat(24)}`, admin)).status).toBe(404);
  });

  it('records a deploy by secret once', async () => {
    const { admin, responder } = await users();
    await make(admin, 'db');
    const deploy = { serviceName: 'db', version: '1', commitSha: 'abcdef1', author: 'dev' };
    const post = () =>
      api('post', '/deploys').set('X-Webhook-Secret', env.WEBHOOK_SECRET).send(deploy);
    expect((await post()).status).toBe(201);
    expect((await post()).status).toBe(409);
    expect((await api('get', '/deploys', responder)).body.meta.total).toBe(1);
    expect((await api('post', '/deploys').send(deploy)).status).toBe(401);
  });
});

describe('incidents', () => {
  it('lists, filters, shows, notes, acknowledges and builds context', async () => {
    const { responder } = await users();
    const id = (await postAlert({ alertName: 'Latency (p99)' })).body.data.incidentId;

    const list = await api('get', '/incidents?status=open&q=(p99)&limit=5', responder);
    expect(list.body).toMatchObject({ meta: { total: 1 }, data: [{ _id: id }] });
    const none = await api('get', '/incidents?q=.*', responder);
    expect(none.body.meta.total).toBe(0);
    expect((await api('get', '/incidents?limit=500', responder)).status).toBe(400);
    expect((await api('get', '/incidents/123', responder)).status).toBe(400);

    const note = await api('post', `/incidents/${id}/notes`, responder).send({ message: 'hi' });
    expect(note.status).toBe(201);
    expect((await api('post', `/incidents/${id}/acknowledge`, responder)).status).toBe(200);
    expect((await api('post', `/incidents/${id}/acknowledge`, responder)).status).toBe(409);

    const detail = await api('get', `/incidents/${id}`, responder);
    expect(detail.body.data.alerts).toHaveLength(1);
    expect(detail.body.data.alerts[0].rawPayload).toBeUndefined();
    expect(detail.body.data.timeline).toHaveLength(3);

    const context = await api('get', `/incidents/${id}/context?format=markdown`, responder);
    expect(context.body.data.markdown).toContain('# Incident context');
    expect((await api('post', `/incidents/${id}/resolve`, responder)).body.data.status).toBe(
      'resolved',
    );
  });
});
