import express from 'express';

import { pool, checkConnection } from './db/pool.js';
import authRoutes from './routes/auth.routes.js';

if (!process.env.PORT) {
  throw new Error("Falta la variable de entorno PORT");
}
const app = express();
const port = process.env.PORT;

app.use(express.json())
app.use(express.urlencoded({extended: true}))

// Rutas de autenticación.
// El gateway ya quitó el prefijo /api/users/, así que aquí se montan en "/".
app.use('/', authRoutes);

// Express
app.get("/health", async (req, res) => {
  try {
    await checkConnection();
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
});

app.get('/', (request, response) => {
  response.send('Hello World!');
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