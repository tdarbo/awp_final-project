// npm run seed:demo — creates 3 roommates and a week of demo events.
// Idempotent: accounts are reused and this week's events created by
// the demo roommates are replaced.
import { Op } from 'sequelize';
import { sequelize, User, Event, EventParticipant } from '../models/index.js';
import seedAdmin from './adminSeed.js';
import { hashPassword } from '../utils/password.js';

const DEMO_PASSWORD = 'roomate123';
const DEMO_USERS = [
  { username: 'alice', displayName: 'Alice', color: '#e8590c' },
  { username: 'bastien', displayName: 'Bastien', color: '#2b8a3e' },
  { username: 'chloe', displayName: 'Chloe', color: '#1971c2' },
];

// Monday 00:00 of the current week (local time)
function mondayOfThisWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
function at(monday, dayOffset, hours, minutes = 0) {
  const d = new Date(monday);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

async function run() {
  await sequelize.authenticate();
  await sequelize.sync();
  await seedAdmin();

  const hash = await hashPassword(DEMO_PASSWORD);
  const users = [];
  for (const u of DEMO_USERS) {
    const [user, created] = await User.findOrCreate({
      where: { username: u.username },
      defaults: { ...u, passwordHash: hash, role: 'member' },
    });
    // Existing demo accounts get their demo name, colour and password back
    if (!created) await user.update({ ...u, passwordHash: hash, isActive: true });
    users.push(user);
  }
  const [alice, bastien, chloe] = users;

  const m = mondayOfThisWeek();
  const oldWhere = {
    createdById: users.map((u) => u.id),
    startAt: { [Op.gte]: m, [Op.lt]: at(m, 7, 0) },
  };
  const old = await Event.findAll({ where: oldWhere, attributes: ['id'] });
  await EventParticipant.destroy({ where: { eventId: old.map((e) => e.id) } });
  await Event.destroy({ where: oldWhere });

  const chores = [
    ['Dishes', 0, 20, alice, true, null],
    ['Take out the bins', 1, 19, bastien, true, 'Recycling bin too'],
    ['Clean the bathroom', 2, 10, chloe, false, null],
    ['Vacuum the living room', 3, 18, alice, false, null],
    ['Dishes', 4, 20, bastien, false, null],
    ['Weekly groceries', 5, 11, chloe, false, 'List is on the fridge'],
    ['Water the plants', 6, 9, null, false, null],
  ];
  for (const [title, day, h, assignee, done, description] of chores) {
    await Event.create({
      type: 'chore',
      title,
      description,
      startAt: at(m, day, h),
      assigneeId: assignee?.id ?? null,
      createdById: alice.id,
      isDone: done,
      doneAt: done ? at(m, day, h + 1) : null,
    });
  }

  const outings = [
    ['Board game night', 2, 20, 23, 'Living room', bastien, [alice, bastien], 'Bring your games!'],
    ['Movie night', 4, 21, 23, 'Downtown cinema', chloe, [chloe, alice], null],
    ['Ski trip', 5, 7, 19, 'La Clusaz', bastien, [bastien, chloe, alice], 'Leaving by car at 7am'],
  ];
  for (const [title, day, h1, h2, location, creator, participants, description] of outings) {
    const event = await Event.create({
      type: 'outing',
      title,
      description,
      location,
      startAt: at(m, day, h1),
      endAt: at(m, day, h2),
      createdById: creator.id,
    });
    await event.setParticipants(participants);
  }

  console.log(`Demo ready: ${users.map((u) => u.username).join(', ')} (password: ${DEMO_PASSWORD})`);
  await sequelize.close();
}

run().catch(async (err) => {
  console.error(err);
  await sequelize.close();
  process.exit(1);
});
