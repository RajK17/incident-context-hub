import { fingerprint, normalizeAlertName } from '../../src/utils/fingerprint.js';

const base = { serviceName: 'payments-api', alertName: 'High Latency', labels: { env: 'prod' } };

describe('fingerprint', () => {
  it('normalizes alert names', () => {
    expect(normalizeAlertName('  High_Latency!! ')).toBe('high-latency');
  });

  it('is 32 hex characters and ignores case and volatile labels', () => {
    const noisy = {
      ...base,
      serviceName: 'Payments-API',
      labels: { env: 'prod', pod: 'x-1', value: '9' },
    };
    expect(fingerprint(base)).toMatch(/^[a-f0-9]{32}$/);
    expect(fingerprint(noisy)).toBe(fingerprint(base));
  });

  it('separates environments and regions', () => {
    expect(fingerprint({ ...base, labels: { env: 'staging' } })).not.toBe(fingerprint(base));
    expect(fingerprint({ ...base, labels: { env: 'prod', region: 'eu' } })).not.toBe(
      fingerprint(base),
    );
  });
});
