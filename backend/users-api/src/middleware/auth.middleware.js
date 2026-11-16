// Middleware para proteger rutas que requieren estar logueado.
//
// Todavía NO se usa en ningún endpoint. Lo dejamos preparado para cuando
// añadas rutas privadas (listas, progreso, etc.).
//
import jwt from 'jsonwebtoken'



// Cómo funcionará:
//   1. Leer el header Authorization: "Bearer <token>".
//   2. Si no hay token, responder 401.
//   3. Verificar el token con jwt.verify(token, process.env.JWT_SECRET).
//      El algoritmo debe ser HS256, el mismo usado al firmarlo.
//   4. Si la firma es inválida o el token expiró, responder 401/403.
//   5. Si es válido, guardar el payload en req.user y llamar a next().
//
// Ejemplo de uso futuro:
//   router.get("/lists", requireAuth, listsController.getAll);
//
// Recuerda: el payload del JWT tendrá { sub: <id>, name: <nombre> },
// así que dentro de una ruta protegida podrás usar req.user.sub.

export function requireAuth(req, res, next) {
  // TODO: implementar los pasos de arriba.
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // si authHeader existe entonces se asigna authHeader.split(' )[1] pero si no entonces se asigna lo que sea authHeader
  if (!token) return res.status(401).json({code: 401, error: "Unauthorized, no hay token"});
  try {
    // verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {algorithms: ['HS256']});
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({code: 401, error: "token invalido"})
  }
}
