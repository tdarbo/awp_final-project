import { badRequest } from './httpError.js';

export const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

// Converts a route id to a positive integer, otherwise 400
export function parseId(value, label = 'Id') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw badRequest(`Invalid ${label.toLowerCase()}`);
  return id;
}

// Converts an optional date; null/'' → null; invalid → 400
export function parseDate(value, label) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw badRequest(`Invalid ${label.toLowerCase()}`);
  return date;
}
