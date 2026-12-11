import { badRequest } from './httpError.js';

export const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

// Convertit un id de route en entier positif, sinon 400
export function parseId(value, label = 'Identifiant') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw badRequest(`${label} invalide`);
  return id;
}

// Convertit une date optionnelle ; null/'' → null ; invalide → 400
export function parseDate(value, label) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw badRequest(`${label} invalide`);
  return date;
}
