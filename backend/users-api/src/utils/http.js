// Pequeños helpers compartidos por los controladores.

// Respuesta estándar para endpoints que aún no están hechos.
// Bórrala de cada controlador según lo vayas implementando.
export function noImplementado(res, endpoint) {
  return res.status(501).json({ code: 501, error: `${endpoint} no implementado` });
}

// TODO (Fase 1): parsearId(valor)
//   Los parámetros de la URL (req.params.id) llegan SIEMPRE como string.
//   Esta función debe devolver un entero positivo o null si no lo es:
//     "12"  -> 12
//     "abc" -> null,  "-3" -> null,  "1.5" -> null,  "0" -> null
//   Pista: Number(valor) y Number.isInteger(n) && n > 0.
//   Úsala en todos los controladores con :id o :anilistId y responde 400 si
//   devuelve null. Así Postgres nunca recibe basura (un "abc" en una columna
//   INT haría que Postgres lanzara un error y respondieras 500 en vez de 400).
export function parsearId(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}
