import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: { notEmpty: true, is: /^[a-z0-9._-]+$/ },
      set(value) {
        this.setDataValue('username', String(value ?? '').trim().toLowerCase());
      },
    },
    displayName: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { notEmpty: true },
    },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM('admin', 'member'),
      allowNull: false,
      defaultValue: 'member',
    },
    color: {
      type: DataTypes.STRING(7),
      allowNull: false,
      defaultValue: '#3b82f6',
      validate: { is: /^#[0-9a-fA-F]{6}$/ },
    },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  {
    // Uniqueness declared here (not with unique: true on the column)
    // to avoid the duplicate indexes created by sync({ alter: true }) on MySQL.
    indexes: [{ unique: true, fields: ['username'], name: 'users_username_unique' }],
    // passwordHash is never returned by default
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    scopes: { withPassword: { attributes: { include: ['passwordHash'] } } },
  }
);

// Extra safety: toJSON never contains the hash
User.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  delete values.passwordHash;
  return values;
};

export default User;
