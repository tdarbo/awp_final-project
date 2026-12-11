import { Router } from 'express';
import { Op } from 'sequelize';
import { Event, User, EventParticipant, sequelize } from '../models/index.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { parseDate, parseId } from '../utils/validators.js';

const router = Router();

const TYPES = ['outing', 'chore'];
const USER_ATTRS = ['id', 'displayName', 'color', 'isActive'];
const INCLUDE = [
  { model: User, as: 'creator', attributes: USER_ATTRS },
  { model: User, as: 'assignee', attributes: USER_ATTRS },
  { model: User, as: 'participants', attributes: USER_ATTRS, through: { attributes: [] } },
];

const isAdmin = (user) => user.role === 'admin';
const canEdit = (event, user) => isAdmin(user) || event.createdById === user.id;
const canToggle = (event, user) => canEdit(event, user) || event.assigneeId === user.id;

async function loadEvent(id) {
  const event = await Event.findByPk(parseId(id), { include: INCLUDE });
  if (!event) throw notFound('Événement introuvable');
  return event;
}

const reload = (id) =>
  Event.findByPk(id, {
    include: INCLUDE,
    order: [[{ model: User, as: 'participants' }, 'displayName', 'ASC']],
  });

// Valide et normalise le corps d'une création / modification
async function readEventBody(body, existing = null) {
  const data = {};
  const { type, title, description, location, startAt, endAt, assigneeId } = body ?? {};

  if (type !== undefined) {
    if (!TYPES.includes(type)) throw badRequest('Type invalide (outing ou chore)');
    data.type = type;
  }
  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) throw badRequest('Le titre est requis');
    if (title.trim().length > 120) throw badRequest('Titre trop long (120 caractères max.)');
    data.title = title.trim();
  }
  if (description !== undefined) data.description = description ? String(description) : null;
  if (location !== undefined) {
    data.location = location ? String(location).trim().slice(0, 120) : null;
  }

  const start = parseDate(startAt, 'Date de début');
  if (start === null) throw badRequest('La date de début est requise');
  if (start !== undefined) data.startAt = start;
  const end = parseDate(endAt, 'Date de fin');
  if (end !== undefined) data.endAt = end;

  if (assigneeId !== undefined) {
    if (assigneeId === null || assigneeId === '') {
      data.assigneeId = null;
    } else {
      const id = parseId(assigneeId, 'Assigné');
      const assignee = await User.findByPk(id);
      if (!assignee || !assignee.isActive) throw badRequest('La personne assignée doit être un coloc actif');
      data.assigneeId = id;
    }
  }

  // Contrôles sur l'état final (création, ou fusion avec l'existant)
  const final = { ...(existing ? existing.get() : {}), ...data };
  if (!final.type) throw badRequest('Le type est requis');
  if (!final.title) throw badRequest('Le titre est requis');
  if (!final.startAt) throw badRequest('La date de début est requise');
  if (final.endAt && new Date(final.endAt) < new Date(final.startAt)) {
    throw badRequest('La date de fin doit être après la date de début');
  }
  return data;
}

// GET /api/events?from=&to=&type=&assigneeId=
router.get('/', async (req, res) => {
  const { from, to, type, assigneeId } = req.query;
  const where = {};
  const and = [];

  const fromDate = parseDate(from, 'Paramètre from');
  const toDate = parseDate(to, 'Paramètre to');
  // Chevauchement de la période : startAt < to ET COALESCE(endAt, startAt) >= from
  if (toDate) and.push({ startAt: { [Op.lt]: toDate } });
  if (fromDate) {
    and.push(
      sequelize.where(sequelize.fn('COALESCE', sequelize.col('Event.endAt'), sequelize.col('Event.startAt')), {
        [Op.gte]: fromDate,
      })
    );
  }
  if (type !== undefined) {
    if (!TYPES.includes(type)) throw badRequest('Type invalide (outing ou chore)');
    where.type = type;
  }
  if (assigneeId !== undefined) where.assigneeId = parseId(assigneeId, 'Assigné');
  if (and.length) where[Op.and] = and;

  const events = await Event.findAll({
    where,
    include: INCLUDE,
    order: [['startAt', 'ASC'], ['id', 'ASC']],
  });
  res.json(events);
});

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  res.json(await loadEvent(req.params.id));
});

// POST /api/events
router.post('/', async (req, res) => {
  const data = await readEventBody(req.body);
  const event = await Event.create({ ...data, createdById: req.user.id });
  res.status(201).json(await reload(event.id));
});

// PUT /api/events/:id — créateur ou admin
router.put('/:id', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (!canEdit(event, req.user)) throw forbidden('Seul le créateur ou l\'admin peut modifier');
  const data = await readEventBody(req.body, event);
  // Une sortie n'a ni assigné ni état « fait » ; une tâche n'a pas de participants
  if (data.type === 'outing' && event.type === 'chore') {
    Object.assign(data, { isDone: false, doneAt: null });
  }
  await event.update(data);
  if (event.type === 'chore') await EventParticipant.destroy({ where: { eventId: event.id } });
  res.json(await reload(event.id));
});

// PATCH /api/events/:id/toggle-done — assigné, créateur ou admin
router.patch('/:id/toggle-done', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'chore') throw badRequest('Seule une tâche peut être cochée');
  if (!canToggle(event, req.user)) throw forbidden('Seul l\'assigné, le créateur ou l\'admin peut cocher');
  const isDone = !event.isDone;
  await event.update({ isDone, doneAt: isDone ? new Date() : null });
  res.json(await reload(event.id));
});

// POST /api/events/:id/join — participer à une sortie
router.post('/:id/join', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'outing') throw badRequest('On ne peut participer qu\'à une sortie');
  await EventParticipant.findOrCreate({ where: { eventId: event.id, userId: req.user.id } });
  res.json(await reload(event.id));
});

// DELETE /api/events/:id/join — se retirer
router.delete('/:id/join', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'outing') throw badRequest('On ne peut participer qu\'à une sortie');
  await EventParticipant.destroy({ where: { eventId: event.id, userId: req.user.id } });
  res.json(await reload(event.id));
});

// DELETE /api/events/:id — créateur ou admin
router.delete('/:id', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (!canEdit(event, req.user)) throw forbidden('Seul le créateur ou l\'admin peut supprimer');
  await sequelize.transaction(async (transaction) => {
    await EventParticipant.destroy({ where: { eventId: event.id }, transaction });
    await event.destroy({ transaction });
  });
  res.status(204).end();
});

export default router;
