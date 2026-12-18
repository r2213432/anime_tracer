// Progress controllers (user_anime_progress table): one row per (user, anime).
// The table has user_id, so every query filters by user_id = req.user.sub.

import { findProgress, deleteProgress as delete_progress, findAllProgress, upsertProgress as upsert_progress } from "../repositories/progress.repository.js";
import { parseId, MAX_INT } from "../utils/http.js";

// Allowed status values: they must match the watch_status ENUM in init.sql.
export const STATUSES = ["watching", "completed", "paused", "dropped"];

// GET /progress?status=watching
// The user's progress, most recently updated first. The status filter is optional.
export async function getAllProgress(req, res) {
  const user_id = req.user.sub;
  const status = req.query.status;
  if (status && !STATUSES.includes(status)){
    return res.status(400).json({code: 400, error: "invalid status"});
  }
  // An empty list is a 200 with [], not a 404.
  const progress = await findAllProgress(user_id, status);
  return res.status(200).json(progress);
}

// GET /progress/:anilistId
// The row for that anime, or 404 if the user has no progress.
export async function getProgress(req, res) {
  const anilistId = parseId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "invalid anilistId"});  
  const user_id = req.user.sub;
  const progress = await findProgress(user_id, anilistId);
  if (!progress) return res.status(404).json({code:404, error: "No progress for this anime and user"});
  return res.status(200).json(progress);
}

// PUT /progress/:anilistId  { episodes_watched?, status? }
// Upsert: creates the row or replaces it, so an omitted field takes its default
// (0 and 'watching') instead of keeping the previous value.
export async function upsertProgress(req, res) {
  const anilistId = parseId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "invalid anilistId"});
  const body = req.body;
  if (typeof body !== "object" || body === null) {
    return res.status(400).json({code: 400, error: "invalid body"});
  }
  let episodes = body.episodes_watched;
  if (episodes === undefined) episodes = 0;
  if (!Number.isInteger(episodes) || episodes < 0 || episodes > MAX_INT) {
    return res.status(400).json({code: 400, error: "invalid episodes_watched"});
  }
  let status = body.status;
  if (status === undefined) status = "watching";
  if (!STATUSES.includes(status)) {
    return res.status(400).json({code: 400, error: "invalid status"});
  }
  const user_id = req.user.sub;
  const progress = await upsert_progress(user_id, anilistId, episodes, status);
  return res.status(200).json(progress);
}

// DELETE /progress/:anilistId
// 204, or 404 if there was no progress for that anime.
export async function deleteProgress(req, res) {
  const anilistId = parseId(req.params.anilistId);
  if (!anilistId) return res.status(400).json({code: 400, error: "invalid anilistId"});
  const user_id = req.user.sub;
  const deleted = await delete_progress(user_id, anilistId);
  if (!deleted) return res.status(404).json({code:404, error: "No progress for this anime and user"});
  return res.status(204).send();
}
