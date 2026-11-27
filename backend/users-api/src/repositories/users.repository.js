// Repositorio de usuarios.
// Aquí vive TODO el SQL relacionado con la tabla "users".
// La idea es que los controladores no escriban SQL directamente:
// controlador = lógica / validación / respuestas HTTP
// repositorio  = consultas a PostgreSQL

import { query } from "../db/pool.js";

// Busca un usuario por nombre sin distinguir mayúsculas (hecho).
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

// Crea un usuario y devuelve solo los campos públicos (hecho).
// passwordHash debe llegar YA hasheado desde el controlador.
//
// Consejo: si el nombre ya existe, esta función lanza el error de Postgres
// (código 23505). El controlador lo captura; no lo traduzcas aquí a menos que
// quieras que el repositorio oculte los códigos de Postgres.
export async function createUser(name, passwordHash) {
  const user_creado = await query(`insert INTO users (name, password_hash) VALUES ($1, $2) RETURNING id, name, avatar_url, created_at`, [name, passwordHash]);
  return user_creado.rows[0]
}
