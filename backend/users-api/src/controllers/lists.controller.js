// Controladores de listas.
//
// Idea clave de seguridad (léela antes de empezar):
//   El usuario SIEMPRE sale del token (req.user.sub), nunca del body ni de la
//   URL. Y cada consulta sobre una lista concreta debe filtrar también por
//   user_id: "WHERE id = $1 AND user_id = $2". Si solo filtras por id, el
//   usuario 5 podría leer o borrar la lista 7 del usuario 3 cambiando el
//   número de la URL (esto se llama IDOR, y es un fallo muy típico).
//   Si la lista no existe O no es suya -> 404 en los dos casos. No digas 403:
//   eso confirma que la lista existe.
//
// Convención de respuestas:
//   200 -> lectura / modificación correcta
//   201 -> creado (devuelve el recurso creado)
//   204 -> borrado correcto, sin body
//   400 -> datos inválidos (id no numérico, nombre vacío...)
//   404 -> no existe o no es del usuario
//   409 -> duplicado (nombre de lista repetido, anime ya en la lista) -> 23505
//
// Express 5 reenvía al middleware de errores lo que lance una función async,
// así que solo necesitas try/catch donde quieras traducir un error concreto
// (como el 23505 a 409, igual que hiciste en signup).

import { noImplementado } from "../utils/http.js";
// TODO: importa parsearId de ../utils/http.js cuando lo implementes,
// y las funciones de ../repositories/lists.repository.js que vayas usando.

// GET /lists
// Devuelve las listas del usuario: [{ id, type, name, item_count }]
// Pista: item_count sale de un LEFT JOIN con list_item + COUNT + GROUP BY.
//   LEFT y no INNER: con INNER las listas vacías desaparecerían.
//   Ordénalas para que salgan primero pending y favourite (ORDER BY type).
// Ojo: COUNT devuelve un bigint, y pg lo convierte en STRING ("3"). Usa
//   COUNT(li.id)::int en el SQL para que llegue como número.
export async function getLists(req, res) {
  return noImplementado(res, "GET /lists");
}

// POST /lists
// Body: { "name": string }  -> crea una lista de tipo 'custom'.
// Pasos:
//   1. Validar que name es string; hacer trim; longitud entre 1 y 50
//      (VARCHAR(50) en init.sql).
//   2. Insertar con type 'custom' FIJO. No aceptes "type" del body: si no, un
//      usuario podría crear una segunda lista 'favourite'... aunque el índice
//      user_list_system_idx lo impediría con un 23505, mejor no llegar ahí.
//   3. 23505 -> 409 (ya tiene una lista con ese nombre, por UNIQUE(user_id, name)).
//   4. 201 con { id, type, name }.
export async function createList(req, res) {
  return noImplementado(res, "POST /lists");
}

// PATCH /lists/:id
// Body: { "name": string }  -> renombra una lista.
// Pasos:
//   1. parsearId(req.params.id) -> 400 si es null.
//   2. Validar name igual que en createList (¿helper compartido?).
//   3. UPDATE ... SET name = $1 WHERE id = $2 AND user_id = $3 RETURNING ...
//      Si RETURNING no devuelve filas -> 404.
//   4. 23505 -> 409.
// Decisión tuya: ¿se pueden renombrar pending y favourite? Si no, añade
//   "AND type = 'custom'" y piensa qué código devolver.
export async function renameList(req, res) {
  return noImplementado(res, "PATCH /lists/:id");
}

// DELETE /lists/:id
// Borra una lista custom. Sus items se borran solos por ON DELETE CASCADE.
// Pasos:
//   1. parsearId -> 400.
//   2. DELETE ... WHERE id = $1 AND user_id = $2 AND type = 'custom'
//      Con rowCount sabes si borró algo: 0 -> 404.
//   3. 204 sin body.
// Mejora opcional: distinguir "no existe" (404) de "es una lista del sistema"
//   (400 o 409) haciendo antes un SELECT. Con el WHERE de arriba ambos dan 404,
//   que también es aceptable.
export async function deleteList(req, res) {
  return noImplementado(res, "DELETE /lists/:id");
}

// GET /lists/:id/items
// Devuelve [{ anilist_id, added_at }] de esa lista, más recientes primero.
// Ojo: aquí la tabla consultada es list_item, que NO tiene user_id. Para
//   comprobar que la lista es del usuario:
//   - opción A: primero findListById(listId, userId) -> si no hay, 404.
//   - opción B: un JOIN con user_list filtrando por user_list.user_id.
//   Con la opción B, una lista ajena y una lista vacía dan el mismo [] ...
//   y deberían dar 404 y 200 respectivamente. Por eso la A es más sencilla.
// Solo devuelve ids de AniList: el frontend pedirá títulos e imágenes a
//   anime-api (GET /api/anime/media?ids=1,2,3) en una sola llamada.
export async function getItems(req, res) {
  return noImplementado(res, "GET /lists/:id/items");
}

// POST /lists/:id/items
// Body: { "anilist_id": number }
// Pasos:
//   1. parsearId para el :id de la URL y también para body.anilist_id
//      (que llega como número en JSON, pero valídalo igual).
//   2. Comprobar que la lista es del usuario (opción A de arriba) -> 404.
//   3. INSERT en list_item. 23505 -> 409 (ya está en la lista).
//   4. 201 con { anilist_id, added_at }.
// No compruebes que el anilist_id existe en AniList: eso lo hace el frontend,
//   que solo deja añadir animes que ha obtenido de anime-api.
export async function addItem(req, res) {
  return noImplementado(res, "POST /lists/:id/items");
}

// DELETE /lists/:id/items/:anilistId
// Pasos: parsear los dos ids -> comprobar propiedad de la lista -> DELETE
//   WHERE list_id = $1 AND anilist_id = $2 -> rowCount 0 -> 404 -> si no, 204.
export async function removeItem(req, res) {
  return noImplementado(res, "DELETE /lists/:id/items/:anilistId");
}
