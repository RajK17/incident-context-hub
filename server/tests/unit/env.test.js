import { loadEnv } from '../../src/config/env.js';

const valid = {
  MONGO_URI: 'mongodb://localhost/test',
  JWT_SECRET: 'x'.repeat(32),
  WEBHOOK_SECRET: 'y'.repeat(16),
};

describe('loadEnv', () => {
  it('applies defaults', () => {
    expect(loadEnv(valid)).toMatchObject({ PORT: 4000, CONTEXT_TOKEN_BUDGET: 1500 });
  });

  it('names the bad key without printing its value', () => {
    const load = () => loadEnv({ ...valid, JWT_SECRET: 'short-secret' });
    expect(load).toThrow(/JWT_SECRET/);
    expect(load).not.toThrow(/short-secret/);
  });
});
