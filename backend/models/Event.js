import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Event = sequelize.define(
  'Event',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    type: { type: DataTypes.ENUM('outing', 'chore'), allowNull: false },
    title: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: { notEmpty: { msg: 'Title is required' } },
    },
    description: { type: DataTypes.TEXT, allowNull: true },
    location: { type: DataTypes.STRING(120), allowNull: true },
    startAt: { type: DataTypes.DATE, allowNull: false },
    endAt: { type: DataTypes.DATE, allowNull: true },
    createdById: { type: DataTypes.INTEGER, allowNull: false },
    assigneeId: { type: DataTypes.INTEGER, allowNull: true },
    isDone: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    doneAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    indexes: [{ fields: ['startAt'] }],
    validate: {
      endAfterStart() {
        if (this.endAt && this.startAt && new Date(this.endAt) < new Date(this.startAt)) {
          throw new Error('End date must be after start date');
        }
      },
    },
  }
);

export default Event;
