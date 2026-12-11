// npm run seed:demo — crée 3 colocs et une semaine d'événements de démonstration.
// Idempotent pour les comptes ; les événements de démo existants sont remplacés.
import { sequelize, User, Event, EventParticipant } from '../models/index.js';
import seedAdmin from './adminSeed.js';
import { hashPassword } from '../utils/password.js';

const DEMO_PASSWORD = 'coloc123';
const DEMO_USERS = [
  { username: 'alice', displayName: 'Alice', color: '#e8590c' },
  { username: 'bastien', displayName: 'Bastien', color: '#2b8a3e' },
  { username: 'chloe', displayName: 'Chloé', color: '#1971c2' },
];
const DEMO_TAG = '[démo]';

// Lundi 00:00 de la semaine courante (heure locale)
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
    const [user] = await User.findOrCreate({
      where: { username: u.username },
      defaults: { ...u, passwordHash: hash, role: 'member' },
    });
    users.push(user);
  }
  const [alice, bastien, chloe] = users;

  const old = await Event.findAll({ where: { description: DEMO_TAG } });
  await EventParticipant.destroy({ where: { eventId: old.map((e) => e.id) } });
  await Event.destroy({ where: { description: DEMO_TAG } });

  const m = mondayOfThisWeek();
  const chores = [
    ['Vaisselle', 0, 20, alice, true],
    ['Sortir les poubelles', 1, 19, bastien, true],
    ['Ménage salle de bain', 2, 10, chloe, false],
    ['Aspirateur salon', 3, 18, alice, false],
    ['Vaisselle', 4, 20, bastien, false],
    ['Courses de la semaine', 5, 11, chloe, false],
    ['Arroser les plantes', 6, 9, alice, false],
  ];
  for (const [title, day, h, assignee, done] of chores) {
    await Event.create({
      type: 'chore',
      title,
      description: DEMO_TAG,
      startAt: at(m, day, h),
      assigneeId: assignee.id,
      createdById: alice.id,
      isDone: done,
      doneAt: done ? at(m, day, h + 1) : null,
    });
  }

  const outings = [
    ['Soirée jeux de société', 2, 20, 23, 'Salon', bastien, [alice, bastien]],
    ['Cinéma', 4, 21, 23, 'UGC Bercy', chloe, [chloe, alice]],
    ['Sortie ski', 5, 7, 19, 'La Clusaz', bastien, [bastien, chloe, alice]],
  ];
  for (const [title, day, h1, h2, location, creator, participants] of outings) {
    const event = await Event.create({
      type: 'outing',
      title,
      description: DEMO_TAG,
      location,
      startAt: at(m, day, h1),
      endAt: at(m, day, h2),
      createdById: creator.id,
    });
    await event.setParticipants(participants);
  }

  console.log(`Démo prête : ${users.map((u) => u.username).join(', ')} (mot de passe : ${DEMO_PASSWORD})`);
  await sequelize.close();
}

run().catch(async (err) => {
  console.error(err);
  await sequelize.close();
  process.exit(1);
});
