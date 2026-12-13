// Repositorio de usuarios.
// Aquí vive TODO el SQL relacionado con la tabla "users".
// La idea es que los controladores no escriban SQL directamente:
// controlador = lógica / validación / respuestas HTTP
// repositorio  = consultas a PostgreSQL

import { pool, query } from "../db/pool.js";

// Busca un usuario por nombre sin distinguir mayúsculas.
// Devuelve la fila completa (incluido password_hash) o undefined.
// Consejo: esta fila trae el hash; si algún día añades logs aquí, no
// registres nunca la fila entera.
/**
 * Busca un usuario por nombre 
 * @param {string} name
 * @returns {Promise<object|undefined>}
*/
export async function findByName(name) {
  const resultado_query = await query(`SELECT id, name, password_hash, avatar_url, created_at FROM users WHERE lower(name) = lower($1) `, [name]);
  return resultado_query.rows[0];
}

// Crea el usuario y sus dos listas del sistema en una transacción: o se guarda
// todo o nada. Los errores (p. ej. 23505) llegan al controlador.
export async function createUserWithDefaultLists(name, passwordHash) {
  // Una transacción vive en UNA conexión. pool.query puede usar una distinta en
  // cada llamada, así que aquí se reserva un cliente y se usa hasta el final.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "INSERT INTO users (name, password_hash) VALUES ($1, $2) RETURNING id, name, avatar_url, created_at",
      [name, passwordHash],
    );
    const user = result.rows[0];
    await client.query(
      "INSERT INTO user_list (user_id, type, name) VALUES ($1, 'pending', 'Pending'), ($1, 'favourite', 'Favourites')",
      [user.id],
    );
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release(); // siempre: si no, el pool se queda sin conexiones
  }
}

// Sin password_hash: no hace falta para GET /me y así no puede filtrarse.
export async function findById(id) {
  const resultado_query = await query(`SELECT id, name, avatar_url, created_at FROM users WHERE id = $1`, [id]);
  return resultado_query.rows[0];
}
