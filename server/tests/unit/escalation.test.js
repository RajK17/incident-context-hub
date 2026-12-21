import { jest } from '@jest/globals';
import { createSweepRunner } from '../../src/jobs/escalation.job.js';
import { pickEscalationTarget } from '../../src/services/escalation.service.js';

const chain = ['u1', 'u2'];

describe('pickEscalationTarget', () => {
  it.each([
    ['someone outside the chain goes to the first', 'owner', 'u1', false],
    ['no assignee goes to the first', null, 'u1', false],
    ['the first goes to the second', 'u1', 'u2', false],
    ['the last goes to the admin and stops', 'u2', 'admin', true],
  ])('%s', (_name, current, assigneeUserId, isFinal) => {
    expect(pickEscalationTarget(chain, current, 'admin')).toEqual({ assigneeUserId, isFinal });
  });

  it('goes straight to the admin when there is no chain', () => {
    expect(pickEscalationTarget([], 'u1', 'admin')).toEqual({
      assigneeUserId: 'admin',
      isFinal: true,
    });
  });
});

describe('createSweepRunner', () => {
  it('does not overlap runs and survives a failure', async () => {
    const sweep = jest.fn().mockRejectedValueOnce(new Error('db down')).mockResolvedValue();
    const run = createSweepRunner(sweep);
    await Promise.all([run(), run()]);
    expect(sweep).toHaveBeenCalledTimes(1);
    await run();
    expect(sweep).toHaveBeenCalledTimes(2);
  });
});
