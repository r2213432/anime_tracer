// Rutas de autenticación.
// Este router se monta en app.js sobre la raíz ("/").
// El gateway de nginx quita el prefijo /api/users/, por lo que:
//   /api/users/signup -> este router recibe /signup
//   /api/users/login  -> este router recibe /login
//   /api/users/logout -> este router recibe /logout

import { Router } from "express";
import { signup, login, logout } from "../controllers/auth.controller.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

export default router;
