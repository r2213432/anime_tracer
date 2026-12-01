// Rutas de progreso de visionado. Se monta en app.js sobre "/progress":
//   /api/users/progress          -> este router recibe /
//   /api/users/progress/21       -> este router recibe /21   (21 = anilist_id)
// Todas privadas, igual que las listas.

import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getAllProgress, getProgress, upsertProgress, deleteProgress,
} from "../controllers/progress.controller.js";

const router = Router();
router.use(requireAuth);

router.get("/", getAllProgress);
router.get("/:anilistId", getProgress);
router.put("/:anilistId", upsertProgress);
router.delete("/:anilistId", deleteProgress);

export default router;
