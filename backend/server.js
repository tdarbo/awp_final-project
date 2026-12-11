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
  console.error(`Variables manquantes dans le .env : ${missing.join(', ')}`);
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

// Route API inconnue → 404 JSON
app.use('/api', () => {
  throw notFound('Route inconnue');
});
app.use(errorHandler);

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: process.env.DB_SYNC_ALTER === 'true' });
    await seedAdmin();
    app.listen(PORT, () => console.log(`API Coloc sur http://localhost:${PORT}/api`));
  } catch (err) {
    console.error('Impossible de démarrer le serveur :', err.message);
    process.exit(1);
  }
}

start();
