// Repositorio de listas: todo el SQL de user_list y list_item vive aquí.
// Mismo patrón que users.repository.js: cada función hace UNA consulta con
// parámetros ($1, $2...) y devuelve filas. Nunca concatenes valores en el SQL.

// import { query } from "../db/pool.js";

// TODO (Fase 1): implementa estas funciones según las vayan necesitando los
// controladores de lists.controller.js. Firmas sugeridas:
//
//   findListsByUser(userId)                  -> [{ id, type, name, item_count }]
//   findListById(listId, userId)             -> { id, type, name } | undefined
//   createList(userId, name)                 -> { id, type, name }
//   renameList(listId, userId, name)         -> { id, type, name } | undefined
//   deleteList(listId, userId)               -> boolean (rowCount > 0)
//   findItems(listId)                        -> [{ anilist_id, added_at }]
//   addItem(listId, anilistId)               -> { anilist_id, added_at }
//   removeItem(listId, anilistId)            -> boolean
//
// Recuerda: el userId va en TODAS las consultas sobre user_list.
