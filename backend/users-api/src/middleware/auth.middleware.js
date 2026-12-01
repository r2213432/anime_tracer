// Middleware para proteger rutas que requieren estar logueado.
//
// Comprueba la cabecera "Authorization: Bearer <token>", verifica el JWT con
// HS256 y deja el payload en req.user ({ sub: <id>, name, iat, exp }).
// Dentro de una ruta protegida, el id del usuario es req.user.sub.
//
// Uso:
//   - En una ruta suelta:      router.get("/me", requireAuth, me);
//   - En un router entero:     router.use(requireAuth);  (ver lists.routes.js)
// No lo pongas en app.use global: protegerías también /login y /signup.
//
// Prueba pendiente: un token CADUCADO debe dar 401. Para no esperar un día,
// baja temporalmente jwtExpiresIn en config.js a "5s".

import jwt from 'jsonwebtoken'
import { config } from '../config.js'; // mismo secreto que usa el controlador para firmar

export function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({code: 401, error: "falta cabecera de autenticación"});
  const auth_val = authHeader.split(' ');
  const scheme = auth_val[0];
  if (!scheme || scheme.toLowerCase() !== "bearer") return res.status(401).json({code: 401, error: "el esquema de autenticación debe ser Bearer"})
  const token = auth_val[1]; 
  if (!token) return res.status(401).json({code: 401, error: "Unauthorized, no hay token"});
  try {
    // verificar token
    const decoded = jwt.verify(token, config.jwtSecret, {algorithms: ['HS256']});
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({code: 401, error: "token invalido"})
  }
}
