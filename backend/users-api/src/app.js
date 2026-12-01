import express from 'express';
import { readFileSync } from 'node:fs';
import swaggerUi from 'swagger-ui-express';
import { parse as parseYaml } from 'yaml';

import { pool, checkConnection } from './db/pool.js';
import authRoutes from './routes/auth.routes.js';
import listsRoutes from './routes/lists.routes.js';
import progressRoutes from './routes/progress.routes.js';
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

// Rutas privadas: cada router aplica requireAuth a todas sus rutas.
app.use('/lists', listsRoutes);
app.use('/progress', progressRoutes);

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

// Documentación interactiva (Swagger UI) generada desde openapi.yaml.
//   En local:          http://localhost:3000/docs
//   Por el gateway:    http://localhost:8080/api/users/docs
// Se lee al arrancar: si cambias openapi.yaml, "pnpm dev" no lo detecta
// (solo vigila .js); reinicia el servicio o guarda cualquier .js.
const openapiDoc = parseYaml(readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc, {
  swaggerOptions: { persistAuthorization: true }, // recuerda el token al recargar
}));

// Ruta de prueba protegida: devuelve el payload del token ({ sub, name, iat, exp }).
// Se puede borrar cuando exista GET /me (ver auth.routes.js).
app.get('/', requireAuth,(request, response) => {
  response.send({msg: "Hola mundo", payload: request.user});
});

// 404: se registra después de TODAS las rutas, con el formato de la API.
app.use((req,res)=>{
  return res.status(404).json({code: 404, error: "endpoint no encontrado"})
})

// Middleware de errores (4 parámetros: así lo reconoce Express). Recibe los
// errores que lanzan los controladores async, así que no necesitan try/catch.
//   - Errores con status 4xx (p. ej. JSON mal formado de express.json) -> ese código.
//   - Cualquier otro (Postgres, bugs...) -> 500 con mensaje fijo, sin texto interno.
app.use((err, req, res, next) => {
  console.error(err);
  const cod_error = err.status;
  if (cod_error >= 400 && cod_error < 500) {
    return res.status(cod_error).json({ code: cod_error, error: "petición inválida" });
  }
  return res.status(500).json({ code: 500, error: "error interno del servidor" });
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