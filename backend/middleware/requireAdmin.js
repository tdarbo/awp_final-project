import { forbidden } from '../utils/httpError.js';

export default function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') throw forbidden('Réservé à l\'administrateur');
  next();
}
