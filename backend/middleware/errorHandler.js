import { ValidationError, UniqueConstraintError } from 'sequelize';

// Dernier middleware : convertit toute erreur en { error: "message" }
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  if (err instanceof UniqueConstraintError) {
    return res.status(400).json({ error: 'Cette valeur est déjà utilisée' });
  }
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.errors.map((e) => e.message).join(', ') });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON invalide' });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
}
