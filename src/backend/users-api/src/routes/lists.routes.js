// List routes, mounted on "/lists" in app.js
// (/api/users/lists/7/items arrives here as /7/items).
// All of them are private. Because the router is mounted on "/lists",
// router.use(requireAuth) does not affect /login or /signup.

import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getLists, createList, renameList, deleteList,
  getItems, addItem, removeItem,
} from "../controllers/lists.controller.js";

const router = Router();
router.use(requireAuth);

// The user's lists
router.get("/", getLists);
router.post("/", createList);
router.patch("/:id", renameList);
router.delete("/:id", deleteList);

// Anime inside a list
router.get("/:id/items", getItems);
router.post("/:id/items", addItem);
router.delete("/:id/items/:anilistId", removeItem);

export default router;
