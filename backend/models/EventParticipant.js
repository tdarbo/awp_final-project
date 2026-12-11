import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// "I'm going" join table (outings)
const EventParticipant = sequelize.define(
  'EventParticipant',
  {
    eventId: { type: DataTypes.INTEGER, primaryKey: true },
    userId: { type: DataTypes.INTEGER, primaryKey: true },
  },
  { timestamps: true, updatedAt: false }
);

export default EventParticipant;
