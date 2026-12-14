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

const port = config.port;
const app = express();

app.use(express.json())
app.use(express.urlencoded({extended: true}))

// Authentication routes.
// The gateway already stripped the /api/users/ prefix, so they are mounted on "/".
app.use('/', authRoutes);

// Private routes: each router applies requireAuth to all its routes.
app.use('/lists', listsRoutes);
app.use('/progress', progressRoutes);

// /health must stay public: Docker and the gateway use it to know the service is alive.
app.get("/health", async (req, res) => {
  try {
    await checkConnection();
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
});

// Interactive documentation (Swagger UI) generated from openapi.yaml, at /docs
// (through the gateway: /api/users/docs). The file is read at startup and
// "pnpm dev" only watches .js files, so restart after editing it.
const openapiDoc = parseYaml(readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc, {
  swaggerOptions: { persistAuthorization: true }, // keeps the token across reloads
}));

// Protected test route: returns the token payload ({ sub, name, iat, exp }).
app.get('/', requireAuth,(request, response) => {
  response.send({msg: "Hello world", payload: request.user});
});

// 404: registered after all routes, using the API error format.
app.use((req,res)=>{
  return res.status(404).json({code: 404, error: "endpoint not found"})
})

// Error middleware (Express recognises it by its 4 parameters). It receives the
// errors thrown by async controllers, so they do not need try/catch.
//   - 4xx errors (e.g. malformed JSON from express.json) keep their code.
//   - Anything else returns 500 with a fixed message, without internal details.
app.use((err, req, res, next) => {
  console.error(err);
  const errorStatus = err.status;
  if (errorStatus >= 400 && errorStatus < 500) {
    return res.status(errorStatus).json({ code: errorStatus, error: "invalid request" });
  }
  return res.status(500).json({ code: 500, error: "internal server error" });
});
const server = app.listen(port, () => console.log(`Listening on ${port}`));

function shutdown() {
  console.log("Shutting down...");
  server.close(async () => {
    await pool.end();   // closes the Postgres connections
    process.exit(0);
  });
  // Force exit if something hangs
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);