// List controllers.
//
// Security: the user ALWAYS comes from the token (req.user.sub), never from the
// body or URL. Someone else's list returns 404, like a missing one, so ids cannot
// be probed (IDOR).
//
// The "pending" and "favourite" lists are created at signup. Anime can be added
// and removed, but they cannot be renamed or deleted (403).
//
// Express 5 passes errors from async functions to the error middleware; the
// try/catch blocks only turn Postgres 23505 (duplicate) into a 409.

import * as lists from "../repositories/lists.repository.js";
import { parseId } from "../utils/http.js";

const UNIQUE_VIOLATION = "23505";

function fail(res, code, error) {
  return res.status(code).json({ code, error });
}

// Trimmed name, or null if invalid. 50 matches VARCHAR(50) in init.sql.
function readName(body) {
  if (typeof body?.name !== "string") return null;
  const name = body.name.trim();
  return name.length >= 1 && name.length <= 50 ? name : null;
}

// Shared by the :id routes. Returns the user's list; otherwise sends the error
// response and returns null.
async function findOwnList(req, res) {
  const listId = parseId(req.params.id);
  if (!listId) {
    fail(res, 400, "invalid list id");
    return null;
  }
  const list = await lists.findListById(listId, req.user.sub);
  if (!list) {
    fail(res, 404, "list not found");
    return null;
  }
  return list;
}

// GET /lists
export async function getLists(req, res) {
  return res.status(200).json(await lists.findListsByUser(req.user.sub));
}

// POST /lists  { name }  -> always 'custom': the type is not accepted from the client.
export async function createList(req, res) {
  const name = readName(req.body);
  if (!name) return fail(res, 400, "name must be between 1 and 50 characters");
  try {
    return res.status(201).json(await lists.createList(req.user.sub, name));
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "you already have a list with that name");
    throw error;
  }
}

// PATCH /lists/:id  { name }
export async function renameList(req, res) {
  const list = await findOwnList(req, res);
  if (!list) return;
  if (list.type !== "custom") return fail(res, 403, "this list cannot be renamed");
  const name = readName(req.body);
  if (!name) return fail(res, 400, "name must be between 1 and 50 characters");
  try {
    const renamed = await lists.renameList(list.id, req.user.sub, name);
    if (!renamed) return fail(res, 404, "list not found"); // deleted in the meantime
    return res.status(200).json(renamed);
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "you already have a list with that name");
    throw error;
  }
}

// DELETE /lists/:id  -> its anime are deleted too (ON DELETE CASCADE).
export async function deleteList(req, res) {
  const list = await findOwnList(req, res);
  if (!list) return;
  if (list.type !== "custom") return fail(res, 403, "this list cannot be deleted");
  const deleted = await lists.deleteList(list.id, req.user.sub);
  if (!deleted) return fail(res, 404, "list not found");
  return res.status(204).end();
}

// GET /lists/:id/items  -> ids only; the frontend gets the titles from anime-api.
export async function getItems(req, res) {
  const list = await findOwnList(req, res);
  if (!list) return;
  return res.status(200).json(await lists.findItems(list.id));
}

// POST /lists/:id/items  { anilist_id }
export async function addItem(req, res) {
  const list = await findOwnList(req, res);
  if (!list) return;
  // A real number is required: parseId would accept "21" or true.
  const value = req.body?.anilist_id;
  const anilistId = typeof value === "number" ? parseId(value) : null;
  if (!anilistId) return fail(res, 400, "anilist_id must be a positive integer");
  try {
    return res.status(201).json(await lists.addItem(list.id, anilistId));
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return fail(res, 409, "that anime is already in the list");
    throw error;
  }
}

// DELETE /lists/:id/items/:anilistId
export async function removeItem(req, res) {
  const list = await findOwnList(req, res);
  if (!list) return;
  const anilistId = parseId(req.params.anilistId);
  if (!anilistId) return fail(res, 400, "invalid anilistId");
  const removed = await lists.removeItem(list.id, anilistId);
  if (!removed) return fail(res, 404, "that anime is not in the list");
  return res.status(204).end();
}
