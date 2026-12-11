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
  if (!username || !password) throw badRequest('Username and password are required');

  const user = await User.scope('withPassword').findOne({
    where: { username: String(username).trim().toLowerCase() },
  });
  // Same message in every case so as not to reveal which accounts exist
  if (!user || !(await checkPassword(String(password), user.passwordHash))) {
    throw unauthorized('Incorrect username or password');
  }
  if (!user.isActive) throw unauthorized('This account has been deactivated');

  res.json({ token: signToken(user), user: user.toJSON() });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/me — update own display name and colour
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
  if (!currentPassword || !newPassword) throw badRequest('Current and new password are required');
  if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }

  const user = await User.scope('withPassword').findByPk(req.user.id);
  if (!(await checkPassword(String(currentPassword), user.passwordHash))) {
    throw badRequest('Current password is incorrect');
  }
  user.passwordHash = await hashPassword(String(newPassword));
  await user.save();
  res.json({ message: 'Password changed' });
});

export default router;
