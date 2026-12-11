import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import auth from '../middleware/auth.js';
import { badRequest, unauthorized } from '../utils/httpError.js';
import { checkPassword, hashPassword, MIN_PASSWORD_LENGTH } from '../utils/password.js';

const router = Router();

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) throw badRequest('Identifiant et mot de passe requis');

  const user = await User.scope('withPassword').findOne({
    where: { username: String(username).trim().toLowerCase() },
  });
  // Même message dans tous les cas pour ne pas révéler quels comptes existent
  if (!user || !(await checkPassword(String(password), user.passwordHash))) {
    throw unauthorized('Identifiant ou mot de passe incorrect');
  }
  if (!user.isActive) throw unauthorized('Ce compte est désactivé');

  res.json({ token: signToken(user), user: user.toJSON() });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/me — modifier son nom affiché et sa couleur
router.put('/me', auth, async (req, res) => {
  const { displayName, color } = req.body ?? {};
  if (displayName !== undefined) req.user.displayName = String(displayName).trim();
  if (color !== undefined) req.user.color = color;
  await req.user.save();
  res.json(req.user);
});

// PUT /api/auth/me/password
router.put('/me/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) throw badRequest('Mot de passe actuel et nouveau requis');
  if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères`);
  }

  const user = await User.scope('withPassword').findByPk(req.user.id);
  if (!(await checkPassword(String(currentPassword), user.passwordHash))) {
    throw badRequest('Mot de passe actuel incorrect');
  }
  user.passwordHash = await hashPassword(String(newPassword));
  await user.save();
  res.json({ message: 'Mot de passe modifié' });
});

export default router;
