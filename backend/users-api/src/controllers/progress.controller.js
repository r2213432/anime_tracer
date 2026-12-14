// Controladores de progreso (tabla user_anime_progress).
// Una fila por (usuario, anime): episodios vistos y estado.
//
// Aquí la propiedad es más sencilla que en listas: la tabla YA tiene user_id,
// así que basta con filtrar siempre por user_id = req.user.sub.

import { findProgress, deleteProgress as delete_progress, findAllProgress, upsertProgress as upsert_progress } from "../repositories/progress.repository.js";
import { parsearId, MAX_INT } from "../utils/http.js";

// Valores permitidos de status: deben coincidir con el ENUM watch_status de init.sql.
export const ESTADOS = ["watching", "completed", "paused", "dropped"];

// GET /progress?status=watching
// Progreso del usuario, lo último visto primero. El filtro status es opcional.
export async function getAllProgress(req, res) {
  const user_id = req.user.sub;
  const status = req.query.status;
  if (status && !ESTADOS.includes(status)){
    return res.status(400).json({code: 400, error: "status inválido"});
  }
  // Una lista vacía es un 200 con [], no un 404.
  const progreso = await findAllProgress(user_id, status);
  return res.status(200).json(progreso);
}

// GET /progress/:anilistId
// La fila de ese anime, o 404 si el usuario no tiene progreso.
export async function getProgress(req, res) {
  const anilistId = parsearId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "anilistId inválido"});  
  const user_id = req.user.sub;
  const progreso = await findProgress(user_id, anilistId);
  if (!progreso) return res.status(404).json({code:404, error: "No hay progreso para este anime y usuario"});
  return res.status(200).json(progreso);
}

// PUT /progress/:anilistId
// Body: { "episodes_watched"?: number, "status"?: string }
// Upsert: crea la fila si no existe y la sustituye si existe. Por eso un campo
// que no venga toma su valor por defecto (0 y 'watching'), no conserva el anterior.
export async function upsertProgress(req, res) {
  const anilistId = parsearId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "anilistId inválido"});
  const body = req.body;
  if (typeof body !== "object" || body === null) {
    return res.status(400).json({code: 400, error: "body inválido"});
  }
  let episodes = body.episodes_watched;
  if (episodes === undefined) episodes = 0;
  if (!Number.isInteger(episodes) || episodes < 0 || episodes > MAX_INT) {
    return res.status(400).json({code: 400, error: "episodes_watched inválido"});
  }
  let status = body.status;
  if (status === undefined) status = "watching";
  if (!ESTADOS.includes(status)) {
    return res.status(400).json({code: 400, error: "status inválido"});
  }
  const user_id = req.user.sub;
  const progreso = await upsert_progress(user_id, anilistId, episodes, status);
  return res.status(200).json(progreso);
}

// DELETE /progress/:anilistId
// 204, o 404 si no había progreso de ese anime.
export async function deleteProgress(req, res) {
  const anilistId = parsearId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "anilistId inválido"});
  const user_id = req.user.sub;
  const eliminado = await delete_progress(user_id, anilistId);
  if (!eliminado) return res.status(404).json({code:404, error: "No hay progreso para este anime y usuario"});
  return res.status(204).send();
}
