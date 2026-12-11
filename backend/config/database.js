import { Sequelize } from 'sequelize';

// Connexion MySQL : on réutilise les variables du conteneur Docker (MYSQL_*)
const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE,
  process.env.MYSQL_USER,
  process.env.MYSQL_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    timezone: '+00:00', // dates stockées en UTC
    logging: false,
  }
);

export default sequelize;
