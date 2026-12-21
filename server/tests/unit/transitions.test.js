import { INCIDENT_STATUSES } from '../../src/models/constants.js';
import { canTransition } from '../../src/services/incident.service.js';

const legal = ['open>acknowledged', 'open>resolved', 'acknowledged>resolved'];
const pairs = INCIDENT_STATUSES.flatMap((from) => INCIDENT_STATUSES.map((to) => [from, to]));

describe('canTransition', () => {
  it.each(pairs)('%s to %s', (from, to) => {
    expect(canTransition(from, to)).toBe(legal.includes(`${from}>${to}`));
  });
});
