import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { unauthorized } from '../utils/httpError.js';

// Verifies the JWT then RELOADS the user from the database: a deactivated
// account or a changed role takes effect immediately, even with a still-valid token.
export default async function auth(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw unauthorized('Invalid or expired session');
  }

  const user = await User.findByPk(payload.sub);
  if (!user || !user.isActive) throw unauthorized('Account not found or deactivated');

  req.user = user;
  next();
}
