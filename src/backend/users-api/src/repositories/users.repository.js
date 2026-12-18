// Users repository: all the SQL related to the "users" table. Controllers handle
// logic, validation and HTTP responses; repositories handle PostgreSQL queries.

import { pool, query } from "../db/pool.js";

/**
 * Finds a user by name, case-insensitively.
 * The row includes password_hash: never log it or return it as is.
 * @param {string} name
 * @returns {Promise<object|undefined>}
*/
export async function findByName(name) {
  const queryResult = await query(`SELECT id, name, password_hash, avatar_url, created_at FROM users WHERE lower(name) = lower($1) `, [name]);
  return queryResult.rows[0];
}

// Creates the user and its two system lists in one transaction: all or nothing.
// Errors (e.g. 23505) reach the controller.
export async function createUserWithDefaultLists(name, passwordHash) {
  // A transaction lives on one connection and pool.query may use a different one
  // on each call, so a client is reserved until the end.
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
    client.release(); // always, or the pool runs out of connections
  }
}

// No password_hash: GET /me does not need it, so it cannot leak.
export async function findById(id) {
  const queryResult = await query(`SELECT id, name, avatar_url, created_at FROM users WHERE id = $1`, [id]);
  return queryResult.rows[0];
}

// avatarUrl null removes the picture. Returns the row without password_hash.
export async function updateAvatar(id, avatarUrl) {
  const queryResult = await query(
    `UPDATE users SET avatar_url = $2 WHERE id = $1 RETURNING id, name, avatar_url, created_at`,
    [id, avatarUrl],
  );
  return queryResult.rows[0];
}
