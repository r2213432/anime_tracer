// Rutas de listas. Se monta en app.js sobre "/lists", así que:
//   /api/users/lists              -> este router recibe /
//   /api/users/lists/7/items      -> este router recibe /7/items
//
// TODAS las rutas de este router son privadas: router.use(requireAuth) se
// ejecuta antes que cualquiera de ellas. Como el router está montado en
// "/lists", no afecta a /login ni a /signup.

import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getLists, createList, renameList, deleteList,
  getItems, addItem, removeItem,
} from "../controllers/lists.controller.js";

const router = Router();
router.use(requireAuth);

// Listas del usuario
router.get("/", getLists);
router.post("/", createList);
router.patch("/:id", renameList);
router.delete("/:id", deleteList);

// Animes dentro de una lista
router.get("/:id/items", getItems);
router.post("/:id/items", addItem);
router.delete("/:id/items/:anilistId", removeItem);

export default router;
