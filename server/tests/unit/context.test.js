import { scoreItem, selectWithinBudget } from '../../src/services/context.scoring.js';
import { tokenEstimate } from '../../src/utils/tokenEstimate.js';

const now = new Date('2026-01-01T12:00:00Z');

describe('tokenEstimate', () => {
  it('rounds up at four characters per token', () => {
    expect([tokenEstimate(''), tokenEstimate('abcd'), tokenEstimate('abcde')]).toEqual([0, 1, 2]);
  });
});

describe('scoreItem', () => {
  it('adds recency, proximity, severity and bonus', () => {
    expect(scoreItem({ at: now, depth: 0, severityRank: 4, bonus: 1.5 }, now)).toBe(4.5);
    expect(scoreItem({ depth: 2 }, now)).toBe(0.3);
    expect(scoreItem({ at: new Date(now - 3_600_000), depth: 1 }, now)).toBe(0.968);
  });
});

describe('selectWithinBudget', () => {
  const item = (type, chars, extra) => ({ type, text: 'x'.repeat(chars), reason: 'r', ...extra });

  it('keeps mandatory items, then the best that still fit', () => {
    const candidates = [
      item('must', 40, { mandatory: true }),
      item('low', 8, { depth: 2 }),
      item('big', 400, { bonus: 5 }),
      item('high', 20, { bonus: 1 }),
    ];
    const result = selectWithinBudget(candidates, 17, now);
    expect(result.items.map((i) => i.type)).toEqual(['must', 'high', 'low']);
    expect(result).toMatchObject({ tokenEstimate: 17, omittedCount: 1 });
  });

  it('includes mandatory items even over budget and flattens newlines', () => {
    const result = selectWithinBudget(
      [{ type: 'a', text: 'one\n# two', reason: 'r', mandatory: true }],
      1,
      now,
    );
    expect(result.items[0].text).toBe('one # two');
  });
});
