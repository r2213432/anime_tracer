// Authentication routes, mounted on "/" in app.js.
// The nginx gateway strips the /api/users/ prefix, so /api/users/signup arrives
// here as /signup (same for /login, /logout and /me).

import { Router } from "express";
import { signup, login, logout, me, updateMe } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);
router.patch("/me", requireAuth, updateMe);

export default router;
