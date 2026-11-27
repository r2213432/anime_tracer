// Middleware para proteger rutas que requieren estar logueado.
//
// Todavía no protege ninguna ruta; la primera será "/" en app.js (ver la
// guía allí). Después irán las privadas (listas, progreso, etc.).
//
import jwt from 'jsonwebtoken'
import { config } from '../config.js'; // mismo secreto que usa el controlador para firmar



// Hecho: falta de cabecera, esquema Bearer, token ausente, verificación con
// HS256 y req.user con el payload.
//
// Pendiente (pequeños retoques):
//   - El mensaje del esquema devuelve lo que mandó el cliente. Es mejor un
//     mensaje fijo: no conviene reflejar entrada del usuario en la respuesta.
//   - "authHeader && authHeader.split(' ')" tiene un "authHeader &&" de más:
//     ya comprobaste en la línea anterior que existe.
//   - Aún no está probado: pruébalo con la ruta "/" protegida (ver app.js)
//     y, además de los casos de allí, con un token CADUCADO. Truco para
//     probarlo sin esperar un día: firma uno con expiresIn "5s" en un script
//     aparte o baja el valor temporalmente y espera.
//
// Ejemplo de uso futuro:
//   router.get("/lists", requireAuth, listsController.getAll);
//
// Recuerda: el payload del JWT tendrá { sub: <id>, name: <nombre> },
// así que dentro de una ruta protegida podrás usar req.user.sub.

export function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({code: 401, error: "falta cabecera de autenticación"});
  const auth_val = authHeader && authHeader.split(' ');
  const scheme = auth_val[0];
  if (!scheme || scheme.toLowerCase() !== "bearer") return res.status(401).json({code: 401, error: "Parece que el esquema no es el correcto:\n"+scheme})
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
