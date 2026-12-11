import express from 'express';
import cors from 'cors';
import { sequelize } from './models/index.js';
import seedAdmin from './seed/adminSeed.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import eventsRoutes from './routes/events.routes.js';
import auth from './middleware/auth.js';
import errorHandler from './middleware/errorHandler.js';
import { notFound } from './utils/httpError.js';

const required = ['MYSQL_DATABASE', 'MYSQL_USER', 'MYSQL_PASSWORD', 'JWT_SECRET'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing variables in .env: ${missing.join(', ')}`);
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', auth, usersRoutes);
app.use('/api/events', auth, eventsRoutes);

// Unknown API route → JSON 404
app.use('/api', () => {
  throw notFound('Unknown route');
});
app.use(errorHandler);

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: process.env.DB_SYNC_ALTER === 'true' });
    await seedAdmin();
    app.listen(PORT, () => console.log(`Roomate API on http://localhost:${PORT}/api`));
  } catch (err) {
    console.error('Unable to start the server:', err.message);
    process.exit(1);
  }
}

start();
