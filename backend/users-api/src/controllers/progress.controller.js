// Controladores de progreso (tabla user_anime_progress).
// Una fila por (usuario, anime): episodios vistos y estado.
//
// Aquí la propiedad es más sencilla que en listas: la tabla YA tiene user_id,
// así que basta con filtrar siempre por user_id = req.user.sub.

import { noImplementado, parsearId } from "../utils/http.js";
// TODO: importa parsearId y las funciones de ../repositories/progress.repository.js

// Valores permitidos de status: deben coincidir con el ENUM watch_status de init.sql.
// Valida contra esta lista ANTES de ir a Postgres: un valor fuera del ENUM
// haría que Postgres lanzara un error (código 22P02) y acabaría en 500.
export const ESTADOS = ["watching", "completed", "paused", "dropped"];

// GET /progress?status=watching
// Devuelve todo el progreso del usuario: [{ anilist_id, episodes_watched, status, updated_at }]
// El filtro ?status= es opcional (req.query.status). Si viene, valídalo con
//   ESTADOS.includes(...) -> 400 si no está.
// Pista para el SQL con filtro opcional en UNA consulta:
//   WHERE user_id = $1 AND ($2::watch_status IS NULL OR status = $2)
//   y pasas null como $2 cuando no hay filtro.
// Ordena por updated_at DESC: lo último que viste sale primero.
export async function getAllProgress(req, res) {
  return noImplementado(res, "GET /progress");
}

// GET /progress/:anilistId
// 200 con la fila, o 404 si el usuario no tiene progreso de ese anime.
// (El frontend lo usará en la vista de detalle para pintar "vas por el ep. X").
export async function getProgress(req, res) {
  const anilistId = parsearId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "anilistId inválido"});  
  
}

// PUT /progress/:anilistId
// Body: { "episodes_watched"?: number, "status"?: string }
// PUT = "deja el progreso de este anime así": si no existe se crea, si existe
// se actualiza. Esto en Postgres es un UPSERT:
//
//   INSERT INTO user_anime_progress (user_id, anilist_id, episodes_watched, status)
//   VALUES ($1, $2, $3, $4)
//   ON CONFLICT (user_id, anilist_id)
//   DO UPDATE SET episodes_watched = EXCLUDED.episodes_watched,
//                 status = EXCLUDED.status,
//                 updated_at = now()
//   RETURNING anilist_id, episodes_watched, status, updated_at
//
//   (EXCLUDED = la fila que intentabas insertar. Funciona gracias al
//    UNIQUE (user_id, anilist_id) de init.sql.)
//
// Validación:
//   - parsearId(req.params.anilistId) -> 400.
//   - episodes_watched: entero >= 0 (Number.isInteger). Si falta, usa 0.
//   - status: debe estar en ESTADOS. Si falta, usa 'watching'.
//   - Ojo con 0: "if (!body.episodes_watched)" trata el 0 como "no viene".
//     Usa "=== undefined".
// Respuesta: 200 con la fila (no hace falta distinguir 201 en un upsert).
//
// Mejora opcional: si status es 'completed' y conoces el total de episodios
// (lo sabe AniList, no esta base de datos), el frontend puede mandar
// episodes_watched = total. Mantenlo en el frontend; aquí no consultes AniList.
export async function upsertProgress(req, res) {
  return noImplementado(res, "PUT /progress/:anilistId");
}

// DELETE /progress/:anilistId
// rowCount 0 -> 404; si no, 204.
export async function deleteProgress(req, res) {
  return noImplementado(res, "DELETE /progress/:anilistId");
}
