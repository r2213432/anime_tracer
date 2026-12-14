// Pequeños helpers compartidos por los controladores.

// Mayor valor de una columna INT de Postgres.
export const MAX_INT = 2_147_483_647;

// Los parámetros de la URL llegan como texto. Devuelve un entero positivo que
// quepa en un INT, o null (el controlador responde 400 en vez de que Postgres
// falle y salga un 500).
export function parsearId(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0 || n > MAX_INT) return null;
  return n;
}
