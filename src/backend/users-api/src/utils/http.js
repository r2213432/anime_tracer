// Small helpers shared by the controllers.

// Largest value of a Postgres INT column.
export const MAX_INT = 2_147_483_647;

// URL parameters arrive as text. Returns a positive integer that fits in an INT,
// or null (the controller answers 400 instead of Postgres failing with a 500).
export function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > MAX_INT) return null;
  return n;
}
