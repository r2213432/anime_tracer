import express from 'express';

import { pool, checkConnection } from './db/pool.js';
import authRoutes from './routes/auth.routes.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { config } from './config.js';

// El puerto (con 3000 por defecto) lo resuelve config.js.
const port = config.port;
const app = express();

app.use(express.json())
app.use(express.urlencoded({extended: true}))

// Rutas de autenticación.
// El gateway ya quitó el prefijo /api/users/, así que aquí se montan en "/".
app.use('/', authRoutes);

// Las rutas públicas y de salud van sin protección. /health debe seguir
// siendo pública: la usan Docker y el gateway para saber si el servicio vive.
app.get("/health", async (req, res) => {
  try {
    await checkConnection();
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
});

// Pendiente: proteger la ruta "/" con requireAuth.
//   Qué hay que hacer:
//     1. Importar requireAuth arriba, desde './middleware/auth.middleware.js'
//        (es un export con nombre, así que va entre llaves).
//     2. En app.get('/', ...) añadir requireAuth COMO SEGUNDO ARGUMENTO, entre
//        la ruta y la función final. Express ejecuta los argumentos en orden:
//        si requireAuth responde 401, la función final nunca se ejecuta; si
//        llama a next(), pasa a ella.
//     3. Dentro de la función final ya existe req.user con el payload del
//        token ({ sub, name, iat, exp }). Para probar, en lugar de "Hello
//        World!" puedes devolver ese objeto y ver que es el tuyo.
//   Consejos:
//     - requireAuth NO se pone en app.use global, o protegerías también
//       /login y /signup y nadie podría entrar. Se añade ruta por ruta (o a
//       un router entero con router.use(requireAuth) cuando haya varias).
//     - Por el gateway, la ruta "/" de esta API es /api/users/. nginx reenvía
//       la cabecera Authorization sin tocarla.
//   Pruebas con curl (los 4 primeros deben dar 401):
//     sin cabecera; "Authorization: Basic abc"; "Authorization: Bearer" sin
//     token; "Bearer" con un token manipulado (cambia una letra); y por
//     último un token válido de login, que debe dar 200.
app.get('/', requireAuth,(request, response) => {
  response.send({msg: "Hola mundo", payload: request.user});
});

// 404: se registra después de TODAS las rutas, con el formato de la API.
app.use((req,res)=>{
  return res.status(404).json({code: 404, error: "endpoint no encontrado"})
})

// Middleware de errores (4 parámetros: así lo reconoce Express). Recibe los
// errores que lanzan los controladores async, así que no necesitan try/catch.
//
// Pendiente (hay dos fallos aquí):
//   - err.statusCode es un NÚMERO, no una función: llamarlo con paréntesis
//     lanza un TypeError dentro del propio manejador de errores. Además, en
//     un error cualquiera (p. ej. de Postgres) esa propiedad no existe, y
//     entonces vale undefined. Los errores de body-parser (JSON mal formado)
//     traen el código en err.status y también en err.statusCode.
//   - La condición "cod_error < 500 || cod_error >= 400" se cumple casi
//     siempre (con undefined da false, pero con cualquier número es true).
//     Para decir "entre 400 y 499" necesitas && y no ||.
//   Prueba: manda un body con JSON roto (p. ej. una llave sin cerrar) y debe
//   responder 400, no 500. Un error de la base de datos debe responder 500
//   con un mensaje fijo, sin texto interno.
app.use((err, req, res, next) => {
  console.error(err);
  const cod_error = err.status;
  if (!cod_error) return res.status(500).json({code: 500, error: "Parece que ha habido un error que capturo el middleware de errores"});
  if (cod_error <500 && cod_error >= 400) return res.status(cod_error).json({code: cod_error, error: "Parece que ha habido un error 4xx"});
  return res.status(500).json({code: 500, error: "Parece que ha habido un error que capturo el middleware de errores"})
});
const server = app.listen(port, () => console.log(`Escuchando en ${port}`));

function shutdown() {
  console.log("Cerrando...");
  server.close(async () => {
    await pool.end();   // cierra las conexiones a Postgres
    process.exit(0);
  });
  // Por si algo se queda colgado
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);