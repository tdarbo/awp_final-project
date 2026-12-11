import { Sequelize } from 'sequelize';

// MySQL connection: reuses the Docker container variables (MYSQL_*)
const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE,
  process.env.MYSQL_USER,
  process.env.MYSQL_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    timezone: '+00:00', // dates stored in UTC
    logging: false,
  }
);

export default sequelize;
