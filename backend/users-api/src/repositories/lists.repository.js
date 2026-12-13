// Repositorio de listas: todo el SQL de user_list y list_item vive aquí.
// Los valores van siempre como parámetros ($1, $2...), nunca concatenados.
//
// Todo lo que toca user_list filtra por user_id. Las funciones de list_item no
// pueden hacerlo (la tabla no tiene esa columna), así que el controlador
// comprueba antes con findListById que la lista es del usuario.

import { query } from "../db/pool.js";

export async function findListsByUser(userId) {
  // LEFT JOIN para que las listas vacías también salgan. COUNT devuelve bigint,
  // que pg entrega como texto: ::int lo convierte en número.
  // ORDER BY type sigue el orden del ENUM: pending, favourite, custom.
  const result = await query(
    `SELECT l.id, l.type, l.name, COUNT(li.id)::int AS item_count
       FROM user_list l
       LEFT JOIN list_item li ON li.list_id = l.id
      WHERE l.user_id = $1
      GROUP BY l.id
      ORDER BY l.type, l.id`,
    [userId],
  );
  return result.rows;
}

export async function findListById(listId, userId) {
  const result = await query(
    "SELECT id, type, name FROM user_list WHERE id = $1 AND user_id = $2",
    [listId, userId],
  );
  return result.rows[0];
}

export async function createList(userId, name) {
  const result = await query(
    "INSERT INTO user_list (user_id, type, name) VALUES ($1, 'custom', $2) RETURNING id, type, name",
    [userId, name],
  );
  return result.rows[0];
}

// El "type = 'custom'" repite la regla del controlador: aunque alguien llame a
// esta función sin comprobar nada, las listas del sistema no se tocan.
export async function renameList(listId, userId, name) {
  const result = await query(
    "UPDATE user_list SET name = $1 WHERE id = $2 AND user_id = $3 AND type = 'custom' RETURNING id, type, name",
    [name, listId, userId],
  );
  return result.rows[0];
}

export async function deleteList(listId, userId) {
  const result = await query(
    "DELETE FROM user_list WHERE id = $1 AND user_id = $2 AND type = 'custom'",
    [listId, userId],
  );
  return result.rowCount > 0;
}

export async function findItems(listId) {
  const result = await query(
    "SELECT anilist_id, added_at FROM list_item WHERE list_id = $1 ORDER BY added_at DESC, id DESC",
    [listId],
  );
  return result.rows;
}

export async function addItem(listId, anilistId) {
  const result = await query(
    "INSERT INTO list_item (list_id, anilist_id) VALUES ($1, $2) RETURNING anilist_id, added_at",
    [listId, anilistId],
  );
  return result.rows[0];
}

export async function removeItem(listId, anilistId) {
  const result = await query(
    "DELETE FROM list_item WHERE list_id = $1 AND anilist_id = $2",
    [listId, anilistId],
  );
  return result.rowCount > 0;
}
