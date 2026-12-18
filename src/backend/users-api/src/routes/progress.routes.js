// Watch progress routes, mounted on "/progress" in app.js
// (/api/users/progress/21 arrives here as /21, where 21 = anilist_id).
// All private, like the lists.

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
