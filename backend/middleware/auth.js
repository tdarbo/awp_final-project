import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { unauthorized } from '../utils/httpError.js';

// Vérifie le JWT puis RELIT l'utilisateur en base : un compte désactivé
// ou un rôle modifié est pris en compte immédiatement, même avec un token encore valide.
export default async function auth(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw unauthorized('Session invalide ou expirée');
  }

  const user = await User.findByPk(payload.sub);
  if (!user || !user.isActive) throw unauthorized('Compte introuvable ou désactivé');

  req.user = user;
  next();
}
