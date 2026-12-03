// Repositorio de progreso: todo el SQL de user_anime_progress.

import { query } from "../db/pool.js";

// TODO (Fase 1): firmas sugeridas
//
//   findAllProgress(userId, status)          -> [{ anilist_id, episodes_watched, status, updated_at }]
//                                               (status puede ser null = sin filtro)
//   findProgress(userId, anilistId)          -> fila | undefined
//   upsertProgress(userId, anilistId, episodes, status) -> fila
//   deleteProgress(userId, anilistId)        -> boolean
//
// El SQL del upsert está explicado en progress.controller.js.

export async function deleteProgress(userId, anilistId) {
    let sql = "DELETE FROM user_anime_progress WHERE user_id = $1 AND anilist_id = $2";
    const resultado_query = await query(sql, [userId, anilistId]);
    return resultado_query.rowCount > 0;
}

export async function upsertProgress(userId, anilistId, episodes, status) {
    let sql = "INSERT INTO user_anime_progress (user_id, anilist_id, episodes_watched, status)  VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, anilist_id) DO UPDATE SET episodes_watched = EXCLUDED.episodes_watched, status = EXCLUDED.status, updated_at = now() RETURNING anilist_id, episodes_watched, status, updated_at";
    const resultado_query = await query(sql, [userId, anilistId, episodes, status]);
    return resultado_query.rows[0];
}


export async function findProgress(userId, anilistId) {
    let sql = "SELECT * FROM user_anime_progress WHERE user_id = $1 AND anilist_id = $2";
    const resultado_query = await query(sql, [userId, anilistId]);
    return resultado_query.rows[0];
}

/// Esto devuelve todas las filas de progreso de un usuario (se puede filtrar por status)
/*
* @param {number} userId
* @param {string|null} status
* @returns {Promise<Array<{ anilist_id: number, episodes_watched: number, status: string, updated_at: string }>>}
*/
export async function findAllProgress(userId, status) {
    // El status puede ser null, si no { watching | completed | dropped | paused} que sea una de las anteriores se verifica y obliga en frontend (form) o en el controlador
    if (status) {
        let sql = "SELECT anilist_id, episodes_watched, status, updated_at FROM user_anime_progress WHERE user_id = $1 AND status = $2";
        const resultado_query = await query(sql, [userId, status]);
        return resultado_query.rows;
    }
    let sql = "SELECT anilist_id, episodes_watched, status, updated_at FROM user_anime_progress WHERE user_id = $1";
    const resultado_query = await query(sql, [userId]);
    return resultado_query.rows;    
}
