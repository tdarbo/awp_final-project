import sequelize from '../config/database.js';
import User from './User.js';
import Event from './Event.js';
import EventParticipant from './EventParticipant.js';

// Always explicit foreignKey: otherwise Sequelize infers "creatorId" from the alias
User.hasMany(Event, { as: 'createdEvents', foreignKey: 'createdById' });
User.hasMany(Event, { as: 'assignedEvents', foreignKey: 'assigneeId' });
Event.belongsTo(User, { as: 'creator', foreignKey: 'createdById' });
Event.belongsTo(User, { as: 'assignee', foreignKey: 'assigneeId' });

Event.belongsToMany(User, {
  through: EventParticipant,
  as: 'participants',
  foreignKey: 'eventId',
  otherKey: 'userId',
});
User.belongsToMany(Event, {
  through: EventParticipant,
  as: 'joinedEvents',
  foreignKey: 'userId',
  otherKey: 'eventId',
});

export { sequelize, User, Event, EventParticipant };
