// A single Pool for the whole service, created once and reused.
import pg from "pg";
import { config } from "../config.js";

// "pg" is a CommonJS package, hence the default import
const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,                        // maximum simultaneous connections
  idleTimeoutMillis: 30_000,      // close idle connections after 30 s
  connectionTimeoutMillis: 5_000, // fail if no connection within 5 s
});

// Without this listener, an error on an idle connection (e.g. Postgres restarting)
// would crash the whole Node process
pool.on("error", (err) => {
  console.error("Unexpected error on an idle Postgres connection:", err);
});

// Query shortcut: query("SELECT * FROM users WHERE id = $1", [id])
export const query = (text, params) => pool.query(text, params);

// Checks that the database responds (used by /health)
export async function checkConnection() {
  await pool.query("SELECT 1");
}