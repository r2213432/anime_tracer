// Controladores de listas.
//
// Seguridad: el usuario sale SIEMPRE del token (req.user.sub), nunca del body
// ni de la URL. Una lista ajena responde 404, igual que una que no existe: así
// no se puede averiguar qué ids hay probando números (IDOR).
//
// Las listas "pending" y "favourite" las crea el registro. Se les pueden añadir
// y quitar animes, pero no renombrarlas ni borrarlas (403).
//
// Express 5 manda al middleware de errores lo que lance una función async; los
// try/catch solo traducen el 23505 de Postgres (duplicado) a un 409.

import * as lists from "../repositories/lists.repository.js";
import { parsearId } from "../utils/http.js";

const UNIQUE_VIOLATION = "23505";

function fail(res, code, error) {
  return res.status(code).json({ code, error });
}

// Nombre recortado, o null si no vale. 50 es el VARCHAR(50) de init.sql.
function leerNombre(body) {
  if (typeof body?.name !== "string") return null;
  const name = body.name.trim();
  return name.length >= 1 && name.length <= 50 ? name : null;
}

// Lo que comparten las rutas con :id. Devuelve la lista del usuario o, si no
// puede, responde el error y devuelve null (el controlador solo hace return).
async function buscarListaPropia(req, res) {
  const listId = parsearId(req.params.id);
  if (!listId) {
    fail(res, 400, "id de lista inválido");
    return null;
  }
  const list = await lists.findListById(listId, req.user.sub);
  if (!list) {
    fail(res, 404, "lista no encontrada");
    return null;
  }
  return list;
}

// GET /lists
export async function getLists(req, res) {
  return res.status(200).json(await lists.findListsByUser(req.user.sub));
}

// POST /lists  { name }  -> siempre 'custom': el type no se acepta del cliente.
export async function createList(req, res) {
  const name = leerNombre(req.body);
  if (!name) return fail(res, 400, "el nombre debe tener entre 1 y 50 caracteres");
  try {
    return res.status(201).json(await lists.createList(req.user.sub, name));
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "ya tienes una lista con ese nombre");
    throw error;
  }
}

// PATCH /lists/:id  { name }
export async function renameList(req, res) {
  const list = await buscarListaPropia(req, res);
  if (!list) return;
  if (list.type !== "custom") return fail(res, 403, "esta lista no se puede renombrar");
  const name = leerNombre(req.body);
  if (!name) return fail(res, 400, "el nombre debe tener entre 1 y 50 caracteres");
  try {
    const renamed = await lists.renameList(list.id, req.user.sub, name);
    if (!renamed) return fail(res, 404, "lista no encontrada"); // borrada entretanto
    return res.status(200).json(renamed);
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "ya tienes una lista con ese nombre");
    throw error;
  }
}

// DELETE /lists/:id  -> sus animes se borran solos (ON DELETE CASCADE).
export async function deleteList(req, res) {
  const list = await buscarListaPropia(req, res);
  if (!list) return;
  if (list.type !== "custom") return fail(res, 403, "esta lista no se puede borrar");
  const deleted = await lists.deleteList(list.id, req.user.sub);
  if (!deleted) return fail(res, 404, "lista no encontrada");
  return res.status(204).end();
}

// GET /lists/:id/items  -> solo ids; los títulos los pide el frontend a anime-api.
export async function getItems(req, res) {
  const list = await buscarListaPropia(req, res);
  if (!list) return;
  return res.status(200).json(await lists.findItems(list.id));
}

// POST /lists/:id/items  { anilist_id }
export async function addItem(req, res) {
  const list = await buscarListaPropia(req, res);
  if (!list) return;
  // Se exige un número de verdad: parsearId aceptaría "21" o true.
  const value = req.body?.anilist_id;
  const anilistId = typeof value === "number" ? parsearId(value) : null;
  if (!anilistId) return fail(res, 400, "anilist_id debe ser un entero positivo");
  try {
    return res.status(201).json(await lists.addItem(list.id, anilistId));
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "ese anime ya está en la lista");
    throw error;
  }
}

// DELETE /lists/:id/items/:anilistId
export async function removeItem(req, res) {
  const list = await buscarListaPropia(req, res);
  if (!list) return;
  const anilistId = parsearId(req.params.anilistId);
  if (!anilistId) return fail(res, 400, "anilistId inválido");
  const removed = await lists.removeItem(list.id, anilistId);
  if (!removed) return fail(res, 404, "ese anime no está en la lista");
  return res.status(204).end();
}
