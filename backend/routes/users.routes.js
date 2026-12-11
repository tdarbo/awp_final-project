import { Router } from 'express';
import { User } from '../models/index.js';
import requireAdmin from '../middleware/requireAdmin.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { hashPassword, MIN_PASSWORD_LENGTH } from '../utils/password.js';
import { COLOR_RE, parseId } from '../utils/validators.js';

const router = Router();

const isEnvAdmin = (user) =>
  user.username === String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères`);
  }
}

// Interdit de désactiver l'admin du .env ou son propre compte
function assertCanDeactivate(target, currentUser) {
  if (isEnvAdmin(target)) throw forbidden('Le compte administrateur ne peut pas être désactivé');
  if (target.id === currentUser.id) throw forbidden('Vous ne pouvez pas désactiver votre propre compte');
}

async function findUserOr404(id) {
  const user = await User.findByPk(parseId(id));
  if (!user) throw notFound('Utilisateur introuvable');
  return user;
}

// GET /api/users — colocs actifs ; ?all=true (admin) → tous les comptes
router.get('/', async (req, res) => {
  const all = req.query.all === 'true';
  if (all && req.user.role !== 'admin') throw forbidden('Réservé à l\'administrateur');

  const users = await User.findAll({
    where: all ? {} : { isActive: true },
    attributes: all
      ? undefined
      : ['id', 'username', 'displayName', 'color', 'role'],
    order: [['displayName', 'ASC']],
  });
  res.json(users);
});

// POST /api/users — créer un compte (admin)
router.post('/', requireAdmin, async (req, res) => {
  const { username, displayName, password, color } = req.body ?? {};
  if (!username || !displayName) throw badRequest('Identifiant et nom requis');
  checkPassword(password);
  if (color !== undefined && !COLOR_RE.test(color)) throw badRequest('Couleur invalide (#rrggbb)');

  const user = await User.create({
    username,
    displayName: String(displayName).trim(),
    passwordHash: await hashPassword(password),
    color: color || '#3b82f6',
    role: 'member',
  });
  res.status(201).json(user);
});

// PUT /api/users/:id — modifier (admin)
router.put('/:id', requireAdmin, async (req, res) => {
  const user = await findUserOr404(req.params.id);
  const { displayName, color, isActive, password } = req.body ?? {};

  if (displayName !== undefined) user.displayName = String(displayName).trim();
  if (color !== undefined) {
    if (!COLOR_RE.test(color)) throw badRequest('Couleur invalide (#rrggbb)');
    user.color = color;
  }
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') throw badRequest('isActive doit être un booléen');
    if (!isActive) assertCanDeactivate(user, req.user);
    user.isActive = isActive;
  }
  if (password !== undefined && password !== '') {
    checkPassword(password);
    user.passwordHash = await hashPassword(password);
  }
  await user.save();
  res.json(user);
});

// DELETE /api/users/:id — désactive le compte (admin)
router.delete('/:id', requireAdmin, async (req, res) => {
  const user = await findUserOr404(req.params.id);
  assertCanDeactivate(user, req.user);
  user.isActive = false;
  await user.save();
  res.json(user);
});

export default router;
