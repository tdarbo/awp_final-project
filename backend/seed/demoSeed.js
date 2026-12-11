// npm run seed:demo — crée 3 colocs et une semaine d'événements de démonstration.
// Idempotent : les comptes sont réutilisés et les événements de la semaine
// créés par les colocs de démo sont remplacés.
import { Op } from 'sequelize';
import { sequelize, User, Event, EventParticipant } from '../models/index.js';
import seedAdmin from './adminSeed.js';
import { hashPassword } from '../utils/password.js';

const DEMO_PASSWORD = 'coloc123';
const DEMO_USERS = [
  { username: 'alice', displayName: 'Alice', color: '#e8590c' },
  { username: 'bastien', displayName: 'Bastien', color: '#2b8a3e' },
  { username: 'chloe', displayName: 'Chloé', color: '#1971c2' },
];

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

  const m = mondayOfThisWeek();
  const oldWhere = {
    createdById: users.map((u) => u.id),
    startAt: { [Op.gte]: m, [Op.lt]: at(m, 7, 0) },
  };
  const old = await Event.findAll({ where: oldWhere, attributes: ['id'] });
  await EventParticipant.destroy({ where: { eventId: old.map((e) => e.id) } });
  await Event.destroy({ where: oldWhere });

  const chores = [
    ['Vaisselle', 0, 20, alice, true, null],
    ['Sortir les poubelles', 1, 19, bastien, true, 'Tri sélectif : bac jaune aussi'],
    ['Ménage salle de bain', 2, 10, chloe, false, null],
    ['Aspirateur salon', 3, 18, alice, false, null],
    ['Vaisselle', 4, 20, bastien, false, null],
    ['Courses de la semaine', 5, 11, chloe, false, 'Liste sur le frigo'],
    ['Arroser les plantes', 6, 9, null, false, null],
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
    ['Soirée jeux de société', 2, 20, 23, 'Salon', bastien, [alice, bastien], 'Ramenez vos jeux !'],
    ['Cinéma', 4, 21, 23, 'Cinéma du centre', chloe, [chloe, alice], null],
    ['Sortie ski', 5, 7, 19, 'La Clusaz', bastien, [bastien, chloe, alice], 'Départ en voiture à 7 h'],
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

  console.log(`Démo prête : ${users.map((u) => u.username).join(', ')} (mot de passe : ${DEMO_PASSWORD})`);
  await sequelize.close();
}

run().catch(async (err) => {
  console.error(err);
  await sequelize.close();
  process.exit(1);
});
