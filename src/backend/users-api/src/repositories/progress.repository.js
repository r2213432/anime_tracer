// Progress repository: all the SQL for user_anime_progress.

import { query } from "../db/pool.js";

// Every query filters by user_id: nobody can touch another user's progress.

export async function deleteProgress(userId, anilistId) {
    let sql = "DELETE FROM user_anime_progress WHERE user_id = $1 AND anilist_id = $2";
    const queryResult = await query(sql, [userId, anilistId]);
    return queryResult.rowCount > 0;
}

export async function upsertProgress(userId, anilistId, episodes, status) {
    let sql = "INSERT INTO user_anime_progress (user_id, anilist_id, episodes_watched, status)  VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, anilist_id) DO UPDATE SET episodes_watched = EXCLUDED.episodes_watched, status = EXCLUDED.status, updated_at = now() RETURNING anilist_id, episodes_watched, status, updated_at";
    const queryResult = await query(sql, [userId, anilistId, episodes, status]);
    return queryResult.rows[0];
}


export async function findProgress(userId, anilistId) {
    let sql = "SELECT anilist_id, episodes_watched, status, updated_at FROM user_anime_progress WHERE user_id = $1 AND anilist_id = $2";
    const queryResult = await query(sql, [userId, anilistId]);
    return queryResult.rows[0];
}

/**
* Returns all progress rows of a user, optionally filtered by status.
* @param {number} userId
* @param {string|null} status
* @returns {Promise<Array<{ anilist_id: number, episodes_watched: number, status: string, updated_at: string }>>}
*/
export async function findAllProgress(userId, status) {
    // status is optional; the controller validates its value
    if (status) {
        let sql = "SELECT anilist_id, episodes_watched, status, updated_at FROM user_anime_progress WHERE user_id = $1 AND status = $2 ORDER BY updated_at DESC";
        const queryResult = await query(sql, [userId, status]);
        return queryResult.rows;
    }
    let sql = "SELECT anilist_id, episodes_watched, status, updated_at FROM user_anime_progress WHERE user_id = $1 ORDER BY updated_at DESC";
    const queryResult = await query(sql, [userId]);
    return queryResult.rows;    
}
