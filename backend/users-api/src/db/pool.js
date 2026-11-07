// services/users-api/src/db/pool.js
// Un único Pool para todo el servicio: se crea una vez al arrancar y se reutiliza.
import pg from "pg";

// "pg" es un paquete CommonJS, por eso se importa por defecto y se extrae Pool
const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("Falta la variable de entorno DATABASE_URL");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,                        // conexiones simultáneas como máximo
  idleTimeoutMillis: 30_000,      // cierra conexiones inactivas tras 30 s
  connectionTimeoutMillis: 5_000, // falla si no consigue conexión en 5 s
});

// Sin este listener, un error en una conexión inactiva (por ejemplo, si
// Postgres se reinicia) tumbaría todo el proceso de Node
pool.on("error", (err) => {
  console.error("Error inesperado en una conexión inactiva de Postgres:", err);
});

// Atajo para consultas: query("SELECT * FROM users WHERE id = $1", [id])
export const query = (text, params) => pool.query(text, params);

// Para comprobar al arrancar (o en /health) que la base de datos responde
export async function checkConnection() {
  await pool.query("SELECT 1");
}