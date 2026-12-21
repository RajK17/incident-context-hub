import { Incident } from '../../src/models/Incident.js';
import { Team } from '../../src/models/Team.js';
import { TimelineEvent } from '../../src/models/TimelineEvent.js';
import { User } from '../../src/models/User.js';
import { runEscalationSweep } from '../../src/services/escalation.service.js';
import { addMinutes } from '../../src/utils/time.js';
import { createService, postAlert } from '../helpers/data.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

const user = (name, role = 'responder') =>
  User.create({ name, role, email: `${name}@example.test`, passwordHash: 'x' });

describe('runEscalationSweep', () => {
  it('escalates once when swept twice, then moves to the admin and stops', async () => {
    const [admin, first, second] = await Promise.all([
      user('admin', 'admin'),
      user('first'),
      user('second'),
    ]);
    const team = await Team.create({ name: 'pay', oncallUserIds: [first._id, second._id] });
    await createService({ teamId: team._id, ownerUserId: first._id });
    await postAlert();

    const later = addMinutes(new Date(), 60);
    const counts = await Promise.all([runEscalationSweep(later), runEscalationSweep(later)]);
    expect(counts[0] + counts[1]).toBe(1);
    let incident = await Incident.findOne().lean();
    expect(incident).toMatchObject({ escalationLevel: 1, assigneeUserId: second._id });
    expect(await TimelineEvent.countDocuments({ type: 'escalated' })).toBe(1);

    await runEscalationSweep(addMinutes(later, 60));
    incident = await Incident.findOne().lean();
    expect(incident).toMatchObject({
      escalationLevel: 2,
      assigneeUserId: admin._id,
      nextEscalationAt: null,
    });
    expect(await runEscalationSweep(addMinutes(later, 600))).toBe(0);
  });

  it('leaves incidents that are not yet due', async () => {
    await postAlert();
    expect(await runEscalationSweep(new Date())).toBe(0);
  });
});
