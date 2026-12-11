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
  if (!event) throw notFound('Event not found');
  return event;
}

const reload = (id) =>
  Event.findByPk(id, {
    include: INCLUDE,
    order: [[{ model: User, as: 'participants' }, 'displayName', 'ASC']],
  });

// Validates and normalises the body of a create / update
async function readEventBody(body, existing = null) {
  const data = {};
  const { type, title, description, location, startAt, endAt, assigneeId } = body ?? {};

  if (type !== undefined) {
    if (!TYPES.includes(type)) throw badRequest('Invalid type (outing or chore)');
    data.type = type;
  }
  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) throw badRequest('Title is required');
    if (title.trim().length > 120) throw badRequest('Title is too long (120 characters max.)');
    data.title = title.trim();
  }
  if (description !== undefined) data.description = description ? String(description) : null;
  if (location !== undefined) {
    data.location = location ? String(location).trim().slice(0, 120) : null;
  }

  const start = parseDate(startAt, 'Start date');
  if (start === null) throw badRequest('Start date is required');
  if (start !== undefined) data.startAt = start;
  const end = parseDate(endAt, 'End date');
  if (end !== undefined) data.endAt = end;

  if (assigneeId !== undefined) {
    if (assigneeId === null || assigneeId === '') {
      data.assigneeId = null;
    } else {
      const id = parseId(assigneeId, 'Assignee');
      const assignee = await User.findByPk(id);
      if (!assignee || !assignee.isActive) throw badRequest('The assignee must be an active roommate');
      data.assigneeId = id;
    }
  }

  // Checks on the final state (creation, or merged with the existing event)
  const final = { ...(existing ? existing.get() : {}), ...data };
  if (!final.type) throw badRequest('Type is required');
  if (!final.title) throw badRequest('Title is required');
  if (!final.startAt) throw badRequest('Start date is required');
  if (final.endAt && new Date(final.endAt) < new Date(final.startAt)) {
    throw badRequest('End date must be after start date');
  }
  return data;
}

// GET /api/events?from=&to=&type=&assigneeId=
router.get('/', async (req, res) => {
  const { from, to, type, assigneeId } = req.query;
  const where = {};
  const and = [];

  const fromDate = parseDate(from, 'From parameter');
  const toDate = parseDate(to, 'To parameter');
  // Overlap with the period: startAt < to AND COALESCE(endAt, startAt) >= from
  if (toDate) and.push({ startAt: { [Op.lt]: toDate } });
  if (fromDate) {
    and.push(
      sequelize.where(sequelize.fn('COALESCE', sequelize.col('Event.endAt'), sequelize.col('Event.startAt')), {
        [Op.gte]: fromDate,
      })
    );
  }
  if (type !== undefined) {
    if (!TYPES.includes(type)) throw badRequest('Invalid type (outing or chore)');
    where.type = type;
  }
  if (assigneeId !== undefined) where.assigneeId = parseId(assigneeId, 'Assignee');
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

// PUT /api/events/:id — creator or admin
router.put('/:id', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (!canEdit(event, req.user)) throw forbidden('Only the creator or an admin can edit this event');
  const data = await readEventBody(req.body, event);
  // An outing has no assignee nor "done" state; a chore has no participants
  if (data.type === 'outing' && event.type === 'chore') {
    Object.assign(data, { isDone: false, doneAt: null });
  }
  await event.update(data);
  if (event.type === 'chore') await EventParticipant.destroy({ where: { eventId: event.id } });
  res.json(await reload(event.id));
});

// PATCH /api/events/:id/toggle-done — assignee, creator or admin
router.patch('/:id/toggle-done', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'chore') throw badRequest('Only a chore can be marked as done');
  if (!canToggle(event, req.user)) throw forbidden('Only the assignee, the creator or an admin can mark this chore');
  const isDone = !event.isDone;
  await event.update({ isDone, doneAt: isDone ? new Date() : null });
  res.json(await reload(event.id));
});

// POST /api/events/:id/join — join an outing
router.post('/:id/join', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'outing') throw badRequest('You can only join an outing');
  await EventParticipant.findOrCreate({ where: { eventId: event.id, userId: req.user.id } });
  res.json(await reload(event.id));
});

// DELETE /api/events/:id/join — leave an outing
router.delete('/:id/join', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (event.type !== 'outing') throw badRequest('You can only join an outing');
  await EventParticipant.destroy({ where: { eventId: event.id, userId: req.user.id } });
  res.json(await reload(event.id));
});

// DELETE /api/events/:id — creator or admin
router.delete('/:id', async (req, res) => {
  const event = await loadEvent(req.params.id);
  if (!canEdit(event, req.user)) throw forbidden('Only the creator or an admin can delete this event');
  await sequelize.transaction(async (transaction) => {
    await EventParticipant.destroy({ where: { eventId: event.id }, transaction });
    await event.destroy({ transaction });
  });
  res.status(204).end();
});

export default router;
